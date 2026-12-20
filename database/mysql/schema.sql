CREATE TABLE IF NOT EXISTS folders (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY folders_user_name_unique (user_id, name),
  UNIQUE KEY folders_id_user_unique (id, user_id)
);

CREATE TABLE IF NOT EXISTS documents (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  folder_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NULL,
  name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(127) NOT NULL,
  size_bytes BIGINT UNSIGNED NOT NULL,
  storage_key VARCHAR(768) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  starred BOOLEAN NOT NULL DEFAULT FALSE,
  source ENUM('upload', 'tool', 'converted') NOT NULL DEFAULT 'upload',
  pages INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY documents_storage_key_unique (storage_key),
  KEY documents_user_created_idx (user_id, created_at DESC),
  KEY documents_user_folder_idx (user_id, folder_id),
  CONSTRAINT documents_folder_user_fk
    FOREIGN KEY (folder_id)
    REFERENCES folders (id)
    ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS processing_jobs (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  document_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NULL,
  job_type VARCHAR(64) NOT NULL,
  status ENUM('queued', 'running', 'completed', 'failed') NOT NULL DEFAULT 'queued',
  input JSON NULL,
  result JSON NULL,
  error_message TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY processing_jobs_user_created_idx (user_id, created_at DESC),
  KEY processing_jobs_status_created_idx (status, created_at),
  CONSTRAINT processing_jobs_document_user_fk
    FOREIGN KEY (document_id)
    REFERENCES documents (id)
    ON DELETE SET NULL
);

SET @securedocs_source_exists = (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'documents'
    AND column_name = 'source'
);

SET @securedocs_source_migration = IF(
  @securedocs_source_exists = 0,
  'ALTER TABLE documents ADD COLUMN source ENUM(''upload'', ''tool'', ''converted'') NOT NULL DEFAULT ''upload'' AFTER starred',
  'SELECT 1'
);

PREPARE securedocs_source_statement FROM @securedocs_source_migration;
EXECUTE securedocs_source_statement;
DEALLOCATE PREPARE securedocs_source_statement;
