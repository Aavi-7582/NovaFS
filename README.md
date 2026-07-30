# Distributed File Storage System

A robust, full-stack Distributed File Storage System featuring chunked uploads, distributed storage nodes, and data reliability mechanisms.

## Reliability Pipeline

The architecture ensures data integrity and availability through a comprehensive reliability pipeline that handles replication and checksum verification.

### Upload Flow

```text
Upload
   │
   ▼
Store Primary
   │
   ▼
Create Replica
   │
   ▼
Generate SHA-256
   │
   ▼
Persist Metadata
```

### Download Flow

```text
Download
   │
   ▼
Read Primary
   │
   ▼
Verify SHA-256
   │
 ┌─┴──────────────┐
 │                │
Valid          Invalid
 │                │
 ▼                ▼
Return      Read Replica
                 │
                 ▼
           Verify SHA-256
                 │
          ┌──────┴──────┐
          │             │
       Valid        Invalid
          │             │
          ▼             ▼
       Return      Integrity Error
```

## Sharing & Permissions

The system supports private, user-to-user file sharing for files owned by a registered account. Sharing is implemented as permission-based metadata in MongoDB rather than by copying the file into another user's storage area.

### How sharing works

1. The file owner opens the share dialog from the UI and searches for another registered user by email.
2. The owner selects a target user and chooses a permission level.
3. The backend creates a share record linking:
  - the file ID
  - the owner (sharedBy)
  - the recipient user (sharedWith)
  - the permission level (`view` or `edit`)
  - the active status of the share
4. The recipient can view shared files from a "Shared With Me" feed and access them through the normal file APIs.

### Permission model

- `view`: allows the recipient to access/download the file.
- `edit`: allows the recipient to perform edit-style actions such as renaming the file.
- `delete`: is restricted to the original owner; shared users cannot permanently delete the file.

### Access enforcement

Access is enforced by the backend file permission middleware:

- If the requester is the file owner, access is granted directly.
- Otherwise, the backend checks whether an active share record exists for that file and user.
- If the user only has `view` access, write-like operations such as rename are blocked.

### Share-related API endpoints

- `GET /api/share/search-users` — find users by email address.
- `POST /api/share/file` — create a share record for a file.
- `GET /api/share/shared-with-me` — list files shared with the current user.
- `GET /api/share/my-shared-assets` — list files the current user has shared with others.
- `DELETE /api/share/revoke/:shareId` — revoke access by marking the share record inactive.

### Notes

- Sharing is currently private and user-to-user.
- There is no public anonymous link sharing in the present implementation.
- Revocation is implemented as a soft revoke (`isActive = false`) rather than deleting the underlying file.
