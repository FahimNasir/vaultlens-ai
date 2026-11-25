import { openDB, type DBSchema } from "idb";
import type { VaultRecord } from "../types/vault";

interface VaultDB extends DBSchema {
  records: {
    key: string;
    value: VaultRecord;
    indexes: { "by-date": string };
  };
}

const DB_NAME = "vaultlens-hybrid-db";
const DB_VERSION = 1;

async function getDb() {
  return openDB<VaultDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      const store = db.createObjectStore("records", { keyPath: "id" });
      store.createIndex("by-date", "createdAt");
    },
  });
}

export async function saveVaultRecord(record: VaultRecord): Promise<void> {
  const db = await getDb();
  await db.put("records", record);
}

export async function listVaultRecords(): Promise<VaultRecord[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex("records", "by-date");
  return all.reverse();
}

export async function deleteVaultRecord(id: string): Promise<void> {
  const db = await getDb();
  await db.delete("records", id);
}