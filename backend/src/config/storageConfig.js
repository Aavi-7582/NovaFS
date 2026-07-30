import path from "path";

// Define the base path for storage nodes and temporary uploads
const STORAGE_BASE_DIR = path.join(process.cwd(), "storage");
const TEMP_UPLOADS_DIR = path.join(STORAGE_BASE_DIR, "temp");

// Define storage nodes
const storageNodes = [
  { id: "node1", path: path.join(STORAGE_BASE_DIR, "node1") },
  { id: "node2", path: path.join(STORAGE_BASE_DIR, "node2") },
  { id: "node3", path: path.join(STORAGE_BASE_DIR, "node3") },
];

export default {
  STORAGE_BASE_DIR,
  TEMP_UPLOADS_DIR,
  storageNodes,
};
