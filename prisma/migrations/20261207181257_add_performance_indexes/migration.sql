-- CreateIndex
CREATE INDEX "audit_logs_created" ON "audit_logs"("created_at" DESC);

-- CreateIndex
CREATE INDEX "connections_addressee" ON "connections"("addressee_id", "status", "requester_id");

-- CreateIndex
CREATE INDEX "connections_status" ON "connections"("status");

-- CreateIndex
CREATE INDEX "id_verifications_status" ON "id_verifications"("status", "created_at");

-- CreateIndex
CREATE INDEX "items_created_at" ON "items"("created_at" DESC);

-- CreateIndex
CREATE INDEX "items_owner" ON "items"("owner_id");

-- CreateIndex
CREATE INDEX "moderation_items_queue" ON "moderation_items"("flagged", "status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "responses_user_item" ON "responses"("user_id", "item_id");

-- CreateIndex
CREATE INDEX "sessions_user" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "sessions_expires" ON "sessions"("expires_at");

-- CreateIndex
CREATE INDEX "users_peers" ON "users"("verified_at", "suspended_at", "name");

-- CreateIndex
CREATE INDEX "users_university" ON "users"("university");

-- CreateIndex
CREATE INDEX "workspaces_owner" ON "workspaces"("owner_id", "created_at");
