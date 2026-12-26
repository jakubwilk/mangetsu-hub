-- New embedding model: 1024 dimensions instead of 4096. Vectors of two models cannot be compared or
-- converted, so the old ones are cleared — run `pnpm rag:embed` afterwards to compute them again.
-- Until then, search works on full text and trigrams only.
ALTER TABLE "chunks" ALTER COLUMN "embedding" TYPE vector(1024) USING NULL;
