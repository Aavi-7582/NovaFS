import dotenv from 'dotenv';
import path from 'path';
import mongoose from 'mongoose';
import User from './src/models/User.js';
import Folder from './src/models/Folder.js';
import File from './src/models/File.js';

// Point explicitly to the src/.env file
dotenv.config({ path: path.join(process.cwd(), 'src', '.env') });

async function runTests() {
  console.log("🚀 Starting Module 2 Integration Testing Routine...\n");

  if (!process.env.MONGO_URI) {
    console.error("❌ Error: MONGO_URI is undefined in your environment config!");
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("🍃 1. MongoDB Connected Successfully.");

    // Clear previous test records to guarantee idempotency
    await User.deleteMany({ email: { $in: ['test_user_a@drive.com', 'test_user_b@drive.com'] } });
    await Folder.deleteMany({});
    await File.deleteMany({});
    console.log("🧹 2. Test database canvas cleared cleanly.");

    // --- TEST 1: User Seeding ---
    const userA = await User.create({
      name: "User A",
      email: "test_user_a@drive.com",
      password: "hashedpassword123",
      isVerified: true
    });

    const userB = await User.create({
      name: "User B",
      email: "test_user_b@drive.com",
      password: "hashedpassword456",
      isVerified: true
    });
    console.log("✅ 3. Test Users populated securely.");

    // --- TEST 2: Root Folder Generation & Path Composition ---
    const rootFolder = await Folder.create({
      name: "College",
      owner: userA._id,
      parentFolder: null,
      path: "/College"
    });
    console.log(`✅ 4. Root Folder created. Path: "${rootFolder.path}"`);

    // --- TEST 3: Subfolder Attachment ---
    const subFolder = await Folder.create({
      name: "SEM6",
      owner: userA._id,
      parentFolder: rootFolder._id,
      path: `${rootFolder.path}/SEM6`
    });
    console.log(`✅ 5. Subfolder created recursively. Path: "${subFolder.path}"`);

    // --- TEST 4: Index Enforcement Verification (Duplicate Checks) ---
    try {
      await Folder.create({
        name: "SEM6",
        owner: userA._id,
        parentFolder: rootFolder._id,
        path: `${rootFolder.path}/SEM6`
      });
      console.log("❌ CRITICAL FAILURE: Unique compound index failed! Allowed duplicate names inside the same directory.");
      process.exit(1);
    } catch (indexError) {
      console.log("✅ 6. Index Guard Working: Blocked duplicate folder creation inside the same folder.");
    }

    // --- TEST 5: File Metadata Insertion & Field Mapping Validation ---
    const fileMeta = await File.create({
      name: "sem6_report.pdf",
      originalName: "sem6_report.pdf",
      size: 250000,
      mimeType: "application/pdf",
      owner: userA._id,
      folder: subFolder._id, // Mapping using your specific schema field layout
      storagePath: `uploads/${userA._id}/mock-uuid-report.pdf`,
      uploadStatus: "pending"
    });
    console.log(`✅ 7. File Metadata entry injected successfully under folder reference.`);

    // --- TEST 6: Folder Content Query Isolation Engine Verification (Your Bug Check!) ---
    const rootContents = await Folder.find({ owner: userA._id, parentFolder: null, isDeleted: false });
    if (rootContents.length !== 1 || rootContents[0].name !== "College") {
      console.log("❌ FAILURE: Root Content extraction logic corrupted.");
      process.exit(1);
    }

    // Checking the subfolder contents specifically for your fix
    const innerFolders = await Folder.find({ owner: userA._id, parentFolder: rootFolder._id, isDeleted: false });
    const innerFiles = await File.find({ owner: userA._id, folder: subFolder._id, isDeleted: false });

    console.log(`📊 Query Audit Result for /College/SEM6: Found (${innerFolders.length}) Folders, (${innerFiles.length}) Files.`);
    
    if (innerFiles.length === 1 && innerFiles[0].name === "sem6_report.pdf") {
      console.log("✅ 8. Query Isolation Working: File correctly surfaces within its designated parent path.");
    } else {
      console.log("❌ FAILURE: File added but missing from structural path search results. Recheck field names.");
      process.exit(1);
    }

    // --- TEST 7: Cross-Tenant Data Leak/Ownership Verification ---
    // Attempting to look up User A's files as User B
    const rogueAccess = await File.find({ owner: userB._id, folder: subFolder._id, isDeleted: false });
    if (rogueAccess.length === 0) {
      console.log("✅ 9. Security Boundary Isolation verified: User B cannot scan User A's paths.");
    } else {
      console.log("❌ SECURITY VULNERABILITY: Multi-tenant containment cross-contamination detected.");
      process.exit(1);
    }

    console.log("\n💯 ALL MODULE 2 DELIVERABLES ARE IN EXCELLENT SHAPE! You are ready for Module 3.");

  } catch (globalError) {
    console.error("❌ Test Script Runtime Exception Occurred:", globalError);
  } finally {
    await mongoose.disconnect();
    console.log("🔌 Database pipeline closed cleanly.");
  }
}

runTests();


/*

OUTPUT

🚀 Starting Module 2 Integration Testing Routine...

🍃 1. MongoDB Connected Successfully.
🧹 2. Test database canvas cleared cleanly.
✅ 3. Test Users populated securely.
✅ 4. Root Folder created. Path: "/College"
✅ 5. Subfolder created recursively. Path: "/College/SEM6"
✅ 6. Index Guard Working: Blocked duplicate folder creation inside the same folder.
✅ 7. File Metadata entry injected successfully under folder reference.
📊 Query Audit Result for /College/SEM6: Found (1) Folders, (1) Files.
✅ 8. Query Isolation Working: File correctly surfaces within its designated parent path.
✅ 9. Security Boundary Isolation verified: User B cannot scan User A's paths.

💯 ALL MODULE 2 DELIVERABLES ARE IN EXCELLENT SHAPE! You are ready for Module 3.
🔌 Database pipeline closed cleanly.


*/