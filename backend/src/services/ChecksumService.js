import crypto from "crypto";
import fs from "fs";

/**
 * ChecksumService
 * Responsible for generating and verifying file checksums.
 */
class ChecksumService {
  /**
   * Generates a SHA-256 checksum for a given file.
   * @param {string} filePath - Physical path to the file.
   * @returns {Promise<string>} The generated SHA-256 checksum in hex format.
   */
  generateChecksum(filePath) {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash("sha256");
      const stream = fs.createReadStream(filePath);
      
      stream.on("data", (data) => {
        hash.update(data);
      });
      
      stream.on("end", () => {
        resolve(hash.digest("hex"));
      });
      
      stream.on("error", (err) => {
        reject(err);
      });
    });
  }

  /**
   * Verifies if a file matches the expected checksum.
   * @param {string} filePath - Physical path to the file.
   * @param {string} expectedChecksum - The expected SHA-256 checksum.
   * @returns {Promise<boolean>} True if valid, false otherwise.
   */
  async verifyChecksum(filePath, expectedChecksum) {
    if (!fs.existsSync(filePath)) return false;
    try {
      const actualChecksum = await this.generateChecksum(filePath);
      return actualChecksum === expectedChecksum;
    } catch (err) {
      const logger = (await import('../utils/pinoLogger.js')).default;
      logger.error({ event: 'checksum.verify_error', filePath, err: err.message }, `Error verifying checksum for ${filePath}`);
      return false;
    }
  }
}

export default new ChecksumService();
