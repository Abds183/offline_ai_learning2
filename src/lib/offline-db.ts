import type {
  AppSettings,
  ChatMessage,
  Conversation,
  FlashcardDeck,
  LearningPath,
  LibraryItem,
  QuizAttempt,
  StudyDocument,
  StudyTask,
} from "./types";

const DB_NAME = "edge_gallery_offline_vault";
const DB_VERSION = 1;

const STORES = [
  "conversations",
  "messages",
  "documents",
  "library",
  "quizAttempts",
  "flashcards",
  "learningPaths",
  "studyTasks",
  "kv",
] as const;

type StoreName = (typeof STORES)[number];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "light",
  defaultStyle: "Intermediate",
  preferredRuntime: "local-symbolic",
  selectedModelId: "edge-pedagogical-v2",
  ollamaEndpoint: "http://127.0.0.1:11434",
  privacyLocalOnly: true,
  simulateOffline: false,
  socraticDefault: false,
  cloudProvider: "openai",
  cloudApiKey: "",
  studentName: "Learner",
};

function openVault(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const name of STORES) {
          if (!db.objectStoreNames.contains(name)) {
            if (name === "kv") {
              db.createObjectStore(name);
            } else {
              db.createObjectStore(name, { keyPath: "id" });
            }
          }
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function getAllFromStore<T>(storeName: StoreName): Promise<T[]> {
  const db = await openVault();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, "readonly");
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

async function putItem<T>(storeName: StoreName, item: T): Promise<void> {
  const db = await openVault();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function putBulk<T>(storeName: StoreName, items: T[]): Promise<void> {
  const db = await openVault();
  if (!db || items.length === 0) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function deleteItem(storeName: StoreName, id: string): Promise<void> {
  const db = await openVault();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export const offlineVault = {
  async loadWorkspace() {
    const [
      conversations,
      messages,
      documents,
      library,
      quizAttempts,
      flashcards,
      learningPaths,
      studyTasks,
      settings,
      cachedModels,
    ] = await Promise.all([
      getAllFromStore<Conversation>("conversations"),
      getAllFromStore<ChatMessage>("messages"),
      getAllFromStore<StudyDocument>("documents"),
      getAllFromStore<LibraryItem>("library"),
      getAllFromStore<QuizAttempt>("quizAttempts"),
      getAllFromStore<FlashcardDeck>("flashcards"),
      getAllFromStore<LearningPath>("learningPaths"),
      getAllFromStore<StudyTask>("studyTasks"),
      this.getKV<AppSettings>("settings"),
      this.getKV<string[]>("cachedModels"),
    ]);

    return {
      conversations,
      messages,
      documents,
      library,
      quizAttempts,
      flashcards,
      learningPaths,
      studyTasks,
      settings: { ...DEFAULT_SETTINGS, ...(settings ?? {}) },
      cachedModels: cachedModels ?? ["edge-pedagogical-v2", "edge-math-sympy-js", "edge-vision-canvas-v1"],
    };
  },

  async hydrateFromServer(payload: {
    conversations?: Conversation[];
    messages?: ChatMessage[];
    documents?: StudyDocument[];
    library?: LibraryItem[];
    quizAttempts?: QuizAttempt[];
    flashcards?: FlashcardDeck[];
    learningPaths?: LearningPath[];
    studyTasks?: StudyTask[];
  }) {
    await Promise.all([
      putBulk("conversations", payload.conversations ?? []),
      putBulk("messages", payload.messages ?? []),
      putBulk("documents", payload.documents ?? []),
      putBulk("library", payload.library ?? []),
      putBulk("quizAttempts", payload.quizAttempts ?? []),
      putBulk("flashcards", payload.flashcards ?? []),
      putBulk("learningPaths", payload.learningPaths ?? []),
      putBulk("studyTasks", payload.studyTasks ?? []),
    ]);
  },

  saveConversation: (c: Conversation) => putItem("conversations", c),
  deleteConversation: async (id: string) => {
    await deleteItem("conversations", id);
    const msgs = await getAllFromStore<ChatMessage>("messages");
    for (const m of msgs) {
      if (m.conversationId === id) {
        await deleteItem("messages", m.id);
      }
    }
  },
  saveMessage: (m: ChatMessage) => putItem("messages", m),
  saveDocument: (d: StudyDocument) => putItem("documents", d),
  deleteDocument: (id: string) => deleteItem("documents", id),
  saveLibraryItem: (item: LibraryItem) => putItem("library", item),
  deleteLibraryItem: (id: string) => deleteItem("library", id),
  saveQuizAttempt: (q: QuizAttempt) => putItem("quizAttempts", q),
  saveFlashcardDeck: (deck: FlashcardDeck) => putItem("flashcards", deck),
  deleteFlashcardDeck: (id: string) => deleteItem("flashcards", id),
  saveLearningPath: (path: LearningPath) => putItem("learningPaths", path),
  deleteLearningPath: (id: string) => deleteItem("learningPaths", id),
  saveStudyTask: (task: StudyTask) => putItem("studyTasks", task),
  deleteStudyTask: (id: string) => deleteItem("studyTasks", id),

  async getKV<T>(key: string): Promise<T | null> {
    const db = await openVault();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction("kv", "readonly");
        const req = tx.objectStore("kv").get(key);
        req.onsuccess = () => resolve((req.result as T) ?? null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  },

  async setKV<T>(key: string, value: T): Promise<void> {
    const db = await openVault();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction("kv", "readwrite");
        tx.objectStore("kv").put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  },

  async estimateStorageMB(): Promise<{ usedMB: number; quotaMB: number }> {
    if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
      try {
        const est = await navigator.storage.estimate();
        return {
          usedMB: Number(((est.usage ?? 0) / (1024 * 1024)).toFixed(2)),
          quotaMB: Number(((est.quota ?? 1024 * 1024 * 1024) / (1024 * 1024)).toFixed(0)),
        };
      } catch {
        return { usedMB: 1.4, quotaMB: 1024 };
      }
    }
    return { usedMB: 1.4, quotaMB: 1024 };
  },
};
