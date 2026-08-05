#  NovaFS – Distributed Storage Platform

> A production-ready, backend-focused distributed storage platform demonstrating enterprise-grade storage concepts including chunked uploads, storage abstraction, replication, checksum-based integrity verification, fault recovery, secure sharing, and comprehensive observability.

---

## Overview

**NovaFS** is an educational distributed storage platform inspired by enterprise systems like Google Drive, Dropbox, HDFS, and cloud object storage services. Instead of storing files in a single directory, NovaFS introduces:

✅ **Configurable Storage Nodes** – Spread data across multiple storage locations  
✅ **Automatic Replication** – Fault-tolerant data redundancy  
✅ **Integrity Verification** – SHA-256 checksums for data validation  
✅ **Smart Recovery** – Automatic replica fallback on corruption  
✅ **Production Monitoring** – Real-time health and metrics tracking  
✅ **Secure Sharing** – Metadata-driven file sharing without duplication  

Perfect for learning backend architecture, distributed systems, and production-ready engineering practices.

---

## Motivation

### Problems Solved

Traditional file storage systems suffer from critical limitations:

| Problem | Impact | NovaFS Solution |
|---------|--------|-----------------|
| **Single Storage Directory** | All eggs in one basket | Multiple configurable nodes |
| **Single Point of Failure** | Any failure = total data loss | Automatic replication (RF=2) |
| **No Integrity Verification** | Silent data corruption | SHA-256 checksums on every file |
| **No Monitoring** | Blind operations | Real-time health & metrics dashboards |
| **Poor Scalability** | Can't grow beyond single machine | Horizontally scalable architecture |

### Modern Backend Concepts

NovaFS demonstrates:
- Distributed storage design patterns
- Fault tolerance & recovery mechanisms
- Service-oriented architecture
- Storage abstraction layers
- Metadata-driven operations
- Health monitoring & alerting
- Production-ready deployment strategies

---

## Features

### Authentication & Access Control
- JWT-based authentication
- User registration and login
- Secure session management

### File Management
- Hierarchical folder structure
- Chunked file uploads (resumable sessions)
- Multi-threaded downloads
- Batch file deletion
- Comprehensive activity logging

### Distributed Storage
- Multiple configurable storage nodes
- Storage abstraction layer (StorageManager)
- Round-Robin node selection
- Flexible distributed placement strategy
- Configurable storage node count

### Reliability & Integrity
- **Replication Factor 2** – Every file stored on 2 nodes
- **SHA-256 Verification** – Integrity checks on download
- **Replica Fallback** – Automatic recovery from corrupted replicas
- **Manual Recovery Triggers** – Admin-initiated restoration
- **Corruption Detection** – Real-time integrity monitoring

### Secure Sharing
- Private user-to-user file sharing
- Metadata-driven sharing (no file duplication)
- Granular permission levels (View, Edit, Delete, Owner)
- Share revocation and tracking
- "Shared With Me" dashboard

### Monitoring & Observability
- Real-time node health status
- Storage usage metrics dashboard
- Failure simulation for testing
- Replica distribution analytics
- Healthy/Degraded/Corrupted status reporting
- Structured logging with Pino

### Production Ready
- Startup validation checks
- Docker & Docker Compose support
- Health check endpoints
- Centralized configuration
- Comprehensive error handling

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        React Frontend                           │
│                     (React 19 + Vite)                           │
└────────────────────────────────┬────────────────────────────────┘
                                 │
                        ┌────────▼─────────┐
                        │  Express REST    │
                        │      API         │
                        └────────┬─────────┘
                                 │
        ┌────────────────────────┼────────────────────────┐
        │                        │                        │
        ▼                        ▼                        ▼
    ┌───────────┐        ┌──────────────┐        ┌────────────┐
    │ Storage   │        │   Health     │        │  Metrics   │
    │ Manager   │        │   Service    │        │  Service   │
    └─────┬─────┘        └──────────────┘        └────────────┘
          │
          ▼
    ┌───────────────────┐
    │ Replication       │
    │ Manager           │
    └─────┬─────────────┘
          │
          ▼
    ┌───────────────────┐
    │ Checksum Service  │
    │ (SHA-256)         │
    └─────┬─────────────┘
          │
          ▼
    ┌───────────────────┐
    │ Recovery Service  │
    └─────┬─────────────┘
          │
    ┌─────┴──────────────────────┐
    │                            │
    ▼                            ▼
┌────────────┐          ┌──────────────┐
│ Storage    │          │ MongoDB      │
│ Nodes      │          │ Metadata     │
│ (1, 2, 3)  │          │ Store        │
└────────────┘          └──────────────┘
```

---

## Core Components

| Component | Responsibility | Key Features |
|-----------|-----------------|--------------|
| **StorageManager** | Orchestrates all storage operations | Primary coordinator, failure handling |
| **NodeSelector** | Selects optimal storage nodes | Round-Robin algorithm, load balancing |
| **ReplicationManager** | Creates secondary replicas | Dual replication, async processing |
| **ChecksumService** | Integrity validation | SHA-256 generation and verification |
| **RecoveryService** | Restores corrupted/missing data | Replica fallback, automatic healing |
| **HealthService** | Monitors node availability | Real-time status reporting |
| **MetricsService** | Aggregates operational data | Storage usage, replica counts, errors |
| **NodeStateService** | Simulates node failures | Testing fault scenarios |

---

## Request Lifecycle

### Upload Flow

```
Client Request
     │
     ▼
Authentication & Validation
     │
     ▼
Create Upload Session
     │
     ▼
Chunk Upload Handler
     │
     ▼
StorageManager Orchestration
     │
     ├─→ Node Selection (Round-Robin)
     │
     ├─→ Write to Primary Node
     │
     ├─→ Create Replica on Secondary Node
     │
     ├─→ Generate SHA-256 Checksum
     │
     └─→ Persist Metadata to MongoDB
     │
     ▼
Success Response to Client
```

### Download Flow

```
Client Request
     │
     ▼
Authentication & Permission Check
     │
     ▼
Retrieve File Metadata
     │
     ▼
Attempt Read from Primary Node
     │
     ├─→ Verify SHA-256 Checksum
     │   │
     │   ├─→ ✓ Valid → Return to Client
     │   │
     │   └─→ ✗ Invalid → Fallback to Replica
     │
     └─→ Read from Secondary Node
         │
         ├─→ Verify Checksum
         │
         └─→ Return Data or Error

```

---

## Reliability Layer

### Data Redundancy Strategy

- **Replication Factor**: 2 (each file stored on 2 independent nodes)
- **Placement**: Automatic distributed placement via Round-Robin
- **Recovery Trigger**: Automatic on checksum mismatch during download

### Integrity Verification

Every file undergoes SHA-256 checksum validation:

```
Upload Flow:
  File → StorageManager → SHA-256 Generation → Store Metadata

Download Flow:
  Retrieve File → Verify Checksum → Primary Valid? Yes → Return
                                  ↓ No
                                  Read Replica → Verify → Return/Error
```

### Fault Tolerance

| Scenario | Detection | Recovery |
|----------|-----------|----------|
| Node Failure | Health Check Timeout | Read from replica |
| Data Corruption | Checksum Mismatch | Fallback to replica |
| Replica Loss | Metadata Mismatch | Manual recovery trigger |
| Complete Failure | All nodes down | Service unavailable |

---

## Sharing & Authorization

### Metadata-Driven Architecture

Files are **never duplicated** during sharing—only metadata pointers are created.

```
File Owner Actions
     │
     ├─→ Search Target User
     │
     ├─→ Select Permission Level
     │      ├─ View (Read + Download)
     │      ├─ Edit (Read + Rename)
     │      └─ Delete (Owner Only)
     │
     └─→ Create Share Record in MongoDB

Target User
     │
     ├─→ Access "Shared With Me"
     │
     └─→ Download/View without Duplication
```

### Permission Model

| Role | Capabilities |
|------|--------------|
| **Owner** | Full control (R/W/Delete) |
| **View** | Read and Download only |
| **Edit** | Read, Download, and Rename |
| **Delete** | Reserved for Owner only |

---

## Monitoring & Observability

### Health Check Endpoints

| Endpoint | Purpose | Response |
|----------|---------|----------|
| `GET /health` | Liveness probe | Basic service status |
| `GET /api/storage/health` | Storage system status | Node health details |
| `GET /api/storage/metrics` | Operational metrics | Usage and performance data |

### Metrics Tracked

-  **Storage Usage** – Total bytes used vs. available
-  **Node Status** – Healthy/Degraded/Offline state
-  **Replica Distribution** – Replication factor compliance
-  **File Integrity** – Healthy vs. corrupted files
-  **Failure Events** – Node failures and recoveries

### Testing Endpoints

```bash
# Simulate node failure
POST /api/storage/nodes/:nodeId/fail

# Restore failed node
POST /api/storage/nodes/:nodeId/restore
```

---

## Technology Stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React 19, Vite, Axios, Tailwind CSS |
| **Backend** | Node.js 20+, Express.js 4.x |
| **Database** | MongoDB 5.0+, Mongoose ODM |
| **Authentication** | JWT (jsonwebtoken) |
| **File Handling** | Multer, Chunked Upload Protocol |
| **Integrity** | Node.js crypto (SHA-256) |
| **Logging** | Pino (structured logging) |
| **Containerization** | Docker, Docker Compose |
| **Package Manager** | npm 9+ |

---

## Quick Start

### Prerequisites

- Node.js 20+ and npm 9+
- MongoDB 5.0+ (local or Atlas)
- Docker & Docker Compose (optional)

### Local Development

```bash
# Clone repository
git clone https://github.com/yourusername/novafps.git
cd novafps

# Backend setup
cd backend
npm install
cp .env.example .env
npm run dev

# Frontend setup (new terminal)
cd frontend
npm install
npm run dev
```

Access the application at `http://localhost:5173`

### Docker Deployment

```bash
# Build and run containers
docker compose up --build

# View logs
docker compose logs -f

# Stop services
docker compose down
```

---

## Project Structure

```
novafps/
├── backend/
│   ├── config/          # Configuration management
│   ├── constants/       # Application constants
│   ├── controllers/     # Route controllers
│   ├── middleware/      # Express middleware
│   ├── models/          # Mongoose schemas
│   ├── repositories/    # Data access layer
│   ├── routes/          # API route definitions
│   ├── services/        # Business logic
│   │   ├── StorageManager.js
│   │   ├── ReplicationManager.js
│   │   ├── ChecksumService.js
│   │   ├── RecoveryService.js
│   │   ├── HealthService.js
│   │   └── MetricsService.js
│   ├── utils/           # Utility functions
│   ├── validators/      # Input validation
│   ├── logger/          # Pino logging setup
│   ├── uploads/         # Temporary upload storage
│   ├── .env.example     # Environment template
│   └── server.js        # Application entry point
│
├── frontend/
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── pages/       # Page components
│   │   ├── services/    # API services
│   │   ├── hooks/       # Custom hooks
│   │   ├── utils/       # Utility functions
│   │   └── App.jsx      # Root component
│   └── package.json
│
├── docker-compose.yml   # Container orchestration
├── README.md            # This file
└── LICENSE              # MIT License
```

---

## REST API Reference

### Authentication

```http
POST /api/auth/register
POST /api/auth/login
```

### Files

```http
POST   /api/files/upload              # Upload file
GET    /api/files/:id                 # Download file
DELETE /api/files/:id                 # Delete file
POST   /api/files/recover             # Trigger recovery
```

### Folders

```http
POST   /api/folders                   # Create folder
GET    /api/folders                   # List folders
DELETE /api/folders/:id               # Delete folder
```

### Sharing

```http
GET    /api/share/search-users        # Search users
POST   /api/share/file                # Share file
GET    /api/share/shared-with-me      # View received shares
GET    /api/share/my-shared-assets    # View shared files
DELETE /api/share/revoke/:shareId     # Revoke share
```

### Monitoring

```http
GET /health                           # Service liveness
GET /api/storage/health               # Storage system health
GET /api/storage/metrics              # Operational metrics
```

---

## Environment Variables

Create a `.env` file in the backend directory:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database
MONGO_URI=mongodb://localhost:27017/novafps
MONGO_DB_NAME=novafps

# Authentication
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=7d

# Storage Configuration
NODE_COUNT=3
REPLICATION_FACTOR=2
UPLOAD_TEMP=./uploads

# Logging
LOG_LEVEL=info
```

See `.env.example` for the complete configuration template.

---

## Engineering Decisions

### Architecture Patterns

✅ **Service-Oriented Architecture** – Separation of concerns via dedicated services  
✅ **Repository Pattern** – Abstracted data access layer  
✅ **Dependency Injection** – Loose coupling, testable components  

### Storage Strategy

✅ **Storage Abstraction** – StorageManager hides implementation details  
✅ **Round-Robin Placement** – Simple, fair node distribution  
✅ **Metadata-Driven Sharing** – No duplication, efficient storage  

### Reliability

✅ **Dual Replication** – Trade-off: 2x storage for zero data loss  
✅ **SHA-256 Integrity** – Cryptographic verification on every read  
✅ **Replica Fallback** – Graceful degradation on corruption  

### Operations

✅ **Structured Logging** – Pino for JSON logs and correlation IDs  
✅ **Health Checks** – Liveness and readiness probes  
✅ **Startup Validation** – Verify configuration before starting  
✅ **Docker-First** – Production-ready containerization  

</div>
