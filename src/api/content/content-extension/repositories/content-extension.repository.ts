import { Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import {
  AbstractRepository,
  buildListOrderByClause,
  codeOrderBy,
  Content,
  ContentCypherService,
  ContentDescriptor,
  contentMeta,
  getContentModel,
  JsonApiCursorInterface,
  Neo4jService,
  SecurityService,
  SortCriterion,
} from "@carlonicora/nestjs-neo4jsonapi";
import { taxonomyMeta } from "../../../expertise/taxonomy/entities/taxonomy.meta";
import { AccessCypher } from "../../../expertise/access/access.cypher";

/**
 * The Content view: a read-only projection over every label in `config.contentTypes.types`
 * (Article | Discussion | Document | DiscussionReply), with no Neo4j label of its own.
 *
 * It extends `AbstractRepository` over `ContentDescriptor`, and the two hooks the base class
 * builds its queries from are pointed at the library's Content Cypher, the same fragments the
 * library's own `ContentRepository` reads through:
 * - `buildDefaultMatch()` is `ContentCypherService.default()`: the multi-label MATCH with the
 *   framework's company predicate (`$companyId IS NULL OR EXISTS { (content)-[:BELONGS_TO]-(company) }`);
 * - `buildReturnStatement()` is `ContentCypherService.returnStatement()`, which matches the
 *   configured Content model (extension relationships, meta fields).
 *
 * The read predicate (spec §4.1) is `AccessCypher.contentReadable` with no Administrator bypass,
 * applied in each query as before.
 */
@Injectable()
export class ContentExtensionRepository extends AbstractRepository<Content, typeof ContentDescriptor.relationships> {
  protected readonly descriptor = ContentDescriptor;

  constructor(
    neo4j: Neo4jService,
    securityService: SecurityService,
    clsService: ClsService,
    private readonly contentCypherService: ContentCypherService,
  ) {
    super(neo4j, securityService, clsService);
  }

  /**
   * No constraint or index to create: Content owns no label. The base class would otherwise create
   * a `content_id` constraint and a `content_search_index` on a `:Content` label no node carries.
   */
  async onModuleInit(): Promise<void> {}

  /** The library's multi-label Content MATCH, company-scoped by the framework. */
  protected buildDefaultMatch(options?: { searchField?: string; blockCompanyAndUser?: boolean }): string {
    return this.contentCypherService.default(
      options?.searchField
        ? { searchField: options.searchField, blockCompanyAndUser: options.blockCompanyAndUser }
        : undefined,
    );
  }

  protected buildReturnStatement(): string {
    return this.contentCypherService.returnStatement();
  }

  async findByTaxonomy(params: {
    taxonomyId: string;
    term?: string;
    /** Validated by the service (`parseSort`); never request text. */
    orderByFields?: SortCriterion[];
    fetchAll?: boolean;
    cursor?: JsonApiCursorInterface;
  }): Promise<Content[]> {
    const query = this.neo4j.initQuery({
      serialiser: getContentModel(),
      cursor: params.cursor,
      fetchAll: params.fetchAll,
    });

    query.queryParams = { ...query.queryParams, taxonomyId: params.taxonomyId, term: params.term };

    // With a term, every fulltext hit passes the same company-scoped `buildDefaultMatch()` as the
    // plain list, inside a `CALL {}` per hit so the `score` survives (the shape of the base class's
    // fulltext branch).
    query.query += params.term
      ? `
        CALL db.index.fulltext.queryNodes("search_index", $term)
        YIELD node, score
        WITH node AS ${contentMeta.nodeName}, score, company, currentUser
        CALL {
          WITH ${contentMeta.nodeName}, company, currentUser
          ${this.buildDefaultMatch()}
          RETURN true AS ${contentMeta.nodeName}_inCompany
          LIMIT 1
        }
        WITH ${contentMeta.nodeName}, score
      `
      : `
        ${this.buildDefaultMatch()}
      `;

    query.query += `
      MATCH (${contentMeta.nodeName})<-[:HAS_KNOWLEDGE]-(:${taxonomyMeta.labelName} {id: $taxonomyId})
      WHERE ${AccessCypher.contentReadable(contentMeta.nodeName)}
      WITH DISTINCT ${contentMeta.nodeName}${params.term ? `, score` : ``}
      ${buildListOrderByClause({
        nodeAlias: contentMeta.nodeName,
        sort: params.orderByFields,
        defaultOrderBy: codeOrderBy(`${contentMeta.nodeName}.updatedAt DESC`),
        scoreVariable: params.term ? "score" : undefined,
      })}
      {CURSOR}
      ${this.buildReturnStatement()}
    `;

    return this.neo4j.readMany(query);
  }

  /** Everything published inside a community of expertise the current user belongs to. */
  async findForUserFeed(params: { cursor?: JsonApiCursorInterface; fetchAll?: boolean }): Promise<Content[]> {
    const query = this.neo4j.initQuery({
      serialiser: getContentModel(),
      cursor: params.cursor,
      fetchAll: params.fetchAll,
    });

    query.query += `
      ${this.buildDefaultMatch()}
      MATCH (currentUser)-[:HAS_EXPERTISE]->(:CommunityOfExpertise)<-[:CONTAINED_IN]-(${contentMeta.nodeName})
      WHERE ${AccessCypher.contentReadable(contentMeta.nodeName)}
      WITH DISTINCT ${contentMeta.nodeName}
      ${buildListOrderByClause({
        nodeAlias: contentMeta.nodeName,
        defaultOrderBy: codeOrderBy(`${contentMeta.nodeName}.updatedAt DESC`),
      })}
      {CURSOR}
      ${this.buildReturnStatement()}
    `;

    return this.neo4j.readMany(query);
  }
}
