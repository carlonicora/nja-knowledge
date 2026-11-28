export const getFileExtension = (fileType: string): string => {
  switch (fileType) {
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      return "docx";
    case "application/pdf":
      return "pdf";
    case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
      return "xlsx";
    case "application/vnd.openxmlformats-officedocument.presentationml.presentation":
      return "pptx";
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/gif":
      return "gif";
    case "image/webp":
      return "webp";
    case "image/svg+xml":
      return "svg";
    case "text/plain":
      return "txt";
    case "text/html":
      return "html";
    case "text/csv":
      return "csv";
    case "text/markdown":
      return "md";
    case "application/rtf":
      return "rtf";
    case "application/json":
      return "json";
    case "application/xml":
      return "xml";
    default:
      // Unknown MIME type - return empty to prevent arbitrary extensions
      return "";
  }
};
