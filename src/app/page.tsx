"use client";

import {
  Activity,
  ArrowDownToLine,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Cloud,
  FileArchive,
  FileImage,
  FileSpreadsheet,
  FileText,
  Filter,
  Folder,
  FolderClosed,
  Grid2X2,
  HardDrive,
  KeyRound,
  LayoutGrid,
  List,
  LockKeyhole,
  MoreHorizontal,
  Moon,
  Plus,
  Search,
  Settings2,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Upload,
  X,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import FolderComponent from "@/components/ui/folder-component";
import { LiquidButton } from "@/components/ui/liquid-glass-button";
import AuthModal from "@/components/auth-modal";
import { convertDocument, getFileKind } from "@/lib/document-conversion";
import { loadDocuments, readDocument, saveDocument, updateDocument, type DocumentFile } from "@/lib/document-storage";
import {
  createCloudFolder,
  loadCloudFolders,
  loadCloudDocuments,
  setCloudDocumentStarred,
  uploadCloudDocument,
} from "@/lib/cloud-documents";
import { createClient } from "@/lib/supabase/client";
import {
  pulseSpace,
  setPlanetCount,
  setSpaceMode,
  setUploadProgress,
} from "@/lib/space-store";

type Section = "Library" | "PDF tools" | "Security";

const initialFiles: DocumentFile[] = [
  { id: 1, name: "Q3 Brand Guidelines.pdf", kind: "PDF", size: "4.8 MB", updated: "Today, 10:42 AM", folder: "Marketing", color: "lavender", pages: 24, starred: true, source: "mock" },
  { id: 2, name: "Project proposal 2025.docx", kind: "DOCX", size: "2.1 MB", updated: "Yesterday", folder: "Work", color: "blue", pages: 12, source: "mock" },
  { id: 3, name: "Annual report.xlsx", kind: "XLSX", size: "1.6 MB", updated: "May 18, 2025", folder: "Finance", color: "green", source: "mock" },
  { id: 4, name: "Studio moodboard.jpg", kind: "JPG", size: "8.3 MB", updated: "May 16, 2025", folder: "Marketing", color: "peach", source: "mock" },
  { id: 5, name: "Signed agreement.pdf", kind: "PDF", size: "890 KB", updated: "May 14, 2025", folder: "Legal", color: "rose", pages: 6, source: "mock" },
  { id: 6, name: "Research archive.zip", kind: "ZIP", size: "18.4 MB", updated: "May 12, 2025", folder: "Personal", color: "gold", source: "mock" },
];

const toolGroups = [
  { name: "Organize", tools: ["Merge PDF", "Split PDF", "Organize pages", "Extract pages", "Scan to PDF"], icon: LayoutGrid, color: "blue" },
  { name: "Optimize", tools: ["Compress PDF", "Repair PDF", "OCR PDF"], icon: Zap, color: "violet" },
  { name: "Convert", tools: ["PDF to Word", "PDF to JPG", "JPG to PDF", "PDF to text", "DOCX to text", "Text to PDF"], icon: ArrowLeftRight, color: "mint" },
  { name: "Edit", tools: ["Rotate PDF", "Add page numbers", "Add watermark", "Crop PDF"], icon: Settings2, color: "peach" },
  { name: "Protect", tools: ["Protect PDF", "Unlock PDF", "Sign PDF", "Redact PDF", "Compare PDF"], icon: Shield, color: "rose" },
  { name: "AI tools", tools: ["Summarize PDF", "Ask a document", "Extract tables", "Translate PDF"], icon: Sparkles, color: "gold" },
];

const fileIcon = (kind: DocumentFile["kind"], size = 16) => {
  if (kind === "XLSX") return <FileSpreadsheet size={size} />;
  if (kind === "JPG" || kind === "PNG") return <FileImage size={size} />;
  if (kind === "ZIP") return <FileArchive size={size} />;
  return <FileText size={size} />;
};

function Logo() {
  return (
    <div className="brand-lockup">
      <div className="brand-mark"><ShieldCheck size={19} strokeWidth={2.2} /></div>
      <span>secure<span className="brand-soft">docs</span></span>
    </div>
  );
}

function FileArtwork({ file }: { file: DocumentFile }) {
  return (
    <div className={`file-art file-art-${file.color}`}>
      {file.kind === "JPG" || file.kind === "PNG" ? (
        <div className="photo-art">
          <span className="photo-sun" />
          <span className="photo-hill photo-hill-one" />
          <span className="photo-hill photo-hill-two" />
        </div>
      ) : file.kind === "XLSX" ? (
        <div className="sheet-art"><span /><span /><span /><span /><span /><span /><span /><span /><span /></div>
      ) : file.kind === "ZIP" ? (
        <div className="archive-art"><span /><span /><span /><span /><span /></div>
      ) : (
        <div className="paper-art">
          <div className="paper-icon">{fileIcon(file.kind)}</div>
          <span className="paper-line line-wide" />
          <span className="paper-line" />
          <span className="paper-line line-short" />
          <span className="paper-block" />
        </div>
      )}
      <span className={`file-kind kind-${file.kind.toLowerCase()}`}>{file.kind}</span>
    </div>
  );
}

function FileRow({
  file,
  onOpen,
  onStar,
}: {
  file: DocumentFile;
  onOpen: (file: DocumentFile) => void;
  onStar: (id: DocumentFile["id"]) => void;
}) {
  return (
    <div className="file-row">
      <div className={`row-file-icon icon-${file.kind.toLowerCase()}`}>{fileIcon(file.kind, 19)}</div>
      <button className="row-name" onClick={() => onOpen(file)}>{file.name}</button>
      <span className="row-folder"><Folder size={14} /> {file.folder}</span>
      <span className="row-updated">{file.updated}</span>
      <span className="row-size">{file.size}</span>
      <div className="row-actions">
        <button className={`icon-button ${file.starred ? "is-starred" : ""}`} aria-label={file.starred ? "Remove favorite" : "Add favorite"} onClick={() => onStar(file.id)}><Star size={16} fill={file.starred ? "currentColor" : "none"} /></button>
        <button className="icon-button" aria-label="Open document" onClick={() => onOpen(file)}><MoreHorizontal size={18} /></button>
      </div>
    </div>
  );
}

async function hashDocumentPin(pin: string): Promise<string> {
  const bytes = new TextEncoder().encode(`securedocs-pin:${pin}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export default function Home() {
  const router = useRouter();
  const [section, setSection] = useState<Section>("Library");
  const [files, setFiles] = useState(initialFiles);
  const [customFolders, setCustomFolders] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [activeFolder, setActiveFolder] = useState("All files");
  const [listView, setListView] = useState(false);
  const [activeCategory, setActiveCategory] = useState("All tools");
  const [selectedTool, setSelectedTool] = useState("");
  const [previewFile, setPreviewFile] = useState<DocumentFile | null>(null);
  const [toast, setToast] = useState("");
  const [processing, setProcessing] = useState(false);
  const [selectedFileId, setSelectedFileId] = useState("");
  const [isNewFolderOpen, setIsNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [firebaseUserName, setFirebaseUserName] = useState("");
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [documentPinFile, setDocumentPinFile] = useState<DocumentFile | null>(null);
  const [documentPinMode, setDocumentPinMode] = useState<"create" | "unlock">("create");
  const [documentPin, setDocumentPin] = useState("");
  const [documentPinError, setDocumentPinError] = useState("");
  const [showDocumentLibrary, setShowDocumentLibrary] = useState(false);
  const [reduceTransparency, setReduceTransparency] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [saveResultToLibrary, setSaveResultToLibrary] = useState(false);
  const [toolUploadName, setToolUploadName] = useState("");
  const [toolUploading, setToolUploading] = useState(false);
  const [aiTool, setAiTool] = useState("");
  const [aiSelectedFileId, setAiSelectedFileId] = useState("");
  const [aiQuery, setAiQuery] = useState("");
  const [aiOutput, setAiOutput] = useState("");
  const [aiProcessing, setAiProcessing] = useState(false);
  const [aiUploadName, setAiUploadName] = useState("");
  const [aiUploading, setAiUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const toolFileInput = useRef<HTMLInputElement>(null);
  const aiFileInput = useRef<HTMLInputElement>(null);
  const cloudOwner = useRef<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  };

  const updateAuthUser = useCallback((user: User | null) => {
    if (cloudOwner.current !== user?.id) {
      cloudOwner.current = user?.id ?? null;
      setFiles((current) => current.filter((file) => !file.storagePath));
      setCustomFolders([]);
    }
    setAuthUser(user);
  }, []);

  useEffect(() => {
    loadDocuments()
      .then((savedFiles) => {
        if (savedFiles.length) {
          const libraryFiles = savedFiles
            .filter((file) => file.source !== "tool" && file.source !== "converted")
            .map((file) => ({ ...file, source: file.source ?? "upload" }));
          setFiles((current) => [...libraryFiles, ...current.filter((file) => !libraryFiles.some((saved) => saved.id === file.id))]);
        }
      })
      .catch((error: unknown) => showToast(error instanceof Error ? error.message : "Could not load your saved documents."));
  }, []);

  useEffect(() => {
    const saved = window.localStorage.getItem("securedocs-firebase-user");
    if (!saved) return;
    try {
      const user = JSON.parse(saved) as { displayName?: string; email?: string };
      const name = user.displayName || user.email?.split("@")[0] || "";
      window.setTimeout(() => setFirebaseUserName(name), 0);
    } catch {
      window.localStorage.removeItem("securedocs-firebase-user");
    }
  }, []);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
      return;
    }

    const supabase = createClient();
    supabase.auth.getUser().then(({ data, error }) => {
      if (!error) updateAuthUser(data.user);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      updateAuthUser(session?.user ?? null);
    });

    return () => data.subscription.unsubscribe();
  }, [updateAuthUser]);

  const authUserId = authUser?.id;

  useEffect(() => {
    if (!authUserId) return;
    let active = true;
    Promise.all([loadCloudDocuments(), loadCloudFolders()])
      .then(([cloudFiles, folders]) => {
        if (active) {
          setFiles((current) => [
            ...cloudFiles,
            ...current.filter((file) => !file.storagePath),
          ]);
          setCustomFolders(folders);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          showToast(error instanceof Error ? error.message : "Could not load cloud documents.");
        }
      });

    return () => {
      active = false;
    };
  }, [authUserId]);

  useEffect(() => {
    const storedPreference = window.localStorage.getItem("securedocs-reduce-transparency") === "true";
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReduceTransparency(storedPreference);
    document.body.classList.toggle("reduce-transparency", storedPreference);
  }, []);

  useEffect(() => {
    const storedTheme = window.localStorage.getItem("securedocs-theme");
    const nextTheme: "light" | "dark" =
      storedTheme === "dark" || storedTheme === "light"
        ? storedTheme
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(nextTheme);
    document.body.dataset.theme = nextTheme;
  }, []);

  useEffect(() => {
    setPlanetCount(Math.min(8, 5 + customFolders.length));
  }, [customFolders]);

  const filteredFiles = useMemo(() => files.filter((file) => {
    const isLibraryDocument =
      file.source !== "tool" &&
      file.source !== "converted" &&
      (!authUser || file.source !== "mock");
    if (!isLibraryDocument) return false;
    const matchesSearch = file.name.toLowerCase().includes(query.toLowerCase());
    const matchesFolder = activeFolder === "All files" || (activeFolder === "Favorites" ? file.starred : file.folder === activeFolder);
    return matchesSearch && matchesFolder;
  }), [files, query, activeFolder, authUser]);

  const addFiles = async (
    selected: File[],
    source: "upload" | "tool" = "upload",
    protectUpload = true,
  ): Promise<DocumentFile[]> => {
    setUploadProgress(0.08);
    const newFiles: DocumentFile[] = [];
    try {
      for (let index = 0; index < selected.length; index += 1) {
        const file = selected[index];
        const mb = file.size / (1024 * 1024);
        const localFile: DocumentFile = {
          id: Date.now() + index,
          name: file.name,
          kind: getFileKind(file.name),
          size: mb < 1 ? `${Math.max(1, Math.round(file.size / 1024))} KB` : `${mb.toFixed(1)} MB`,
          updated: "Just now",
          folder: "Personal",
          color: ["lavender", "blue", "green", "peach"][index % 4],
          stored: true,
          source,
        };
        const savedFile = authUser
          ? await uploadCloudDocument(
            file,
            file.name,
            authUser.id,
            source,
            source === "upload" && customFolders.includes(activeFolder)
              ? activeFolder
              : "Personal",
          )
          : (await saveDocument(localFile, file), localFile);
        newFiles.push(savedFile);
        setUploadProgress((index + 1) / selected.length);
      }
    } catch (error) {
      if (newFiles.length) {
        setFiles((current) => [...newFiles, ...current]);
      }
      throw error;
    }

    setUploadProgress(1);
    window.setTimeout(() => setSpaceMode("idle"), 350);
    setFiles((current) => [...newFiles, ...current]);
    setActiveFolder("All files");
    setQuery("");
    if (protectUpload && !authUser) {
      setDocumentPinFile(newFiles[0]);
      setDocumentPinMode("create");
      setDocumentPin("");
      setDocumentPinError("");
    }
    showToast(protectUpload && authUser
      ? "Cloud documents are protected by your account; PIN locking is available for local files."
      : source === "tool"
        ? `${selected.length} ${selected.length === 1 ? "file is" : "files are"} ready for processing`
        : `${selected.length} ${selected.length === 1 ? "file" : "files"} ${authUser ? "uploaded to your private library" : "added to your library"}`);
    return newFiles;
  };

  const handleUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!selected.length) return;
    addFiles(selected).catch((error: unknown) => {
      pulseSpace("error", 1300);
      showToast(error instanceof Error ? error.message : "Could not save your files to the library.");
    });
  };

  const toggleStar = (id: DocumentFile["id"]) => {
    const updated = files.find((file) => file.id === id);
    if (!updated) return;
    const next = { ...updated, starred: !updated.starred };
    setFiles((current) => current.map((file) => file.id === id ? next : file));
    if (updated.storagePath && typeof id === "string") {
      setCloudDocumentStarred(id, Boolean(next.starred)).catch((error: unknown) => {
        setFiles((current) => current.map((file) => file.id === id ? updated : file));
        showToast(error instanceof Error ? error.message : "Could not save this favorite.");
      });
    } else if (next.stored) {
      updateDocument(next).catch((error: unknown) => {
        showToast(error instanceof Error ? error.message : "Could not save this favorite.");
      });
    }
  };

  const openDocument = (file: DocumentFile) => {
    if (file.pinHash) {
      setDocumentPinFile(file);
      setDocumentPinMode("unlock");
      setDocumentPin("");
      setDocumentPinError("");
      return;
    }
    setPreviewFile(file);
  };

  const downloadDocument = async (file: DocumentFile) => {
    try {
      const blob = await readDocument(file);
      if (!blob) throw new Error("The document is not available in storage.");

      const url = URL.createObjectURL(blob);
      const link = window.document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Downloaded ${file.name}`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not download this document.");
    }
  };

  const submitDocumentPin = async () => {
    if (!documentPinFile) return;
    if (!/^\d{4,6}$/.test(documentPin)) {
      setDocumentPinError("Use a numeric PIN with 4 to 6 digits.");
      return;
    }

    try {
      const pinHash = await hashDocumentPin(documentPin);
      if (documentPinMode === "create") {
        const protectedFile = { ...documentPinFile, pinHash };
        await updateDocument(protectedFile);
        setFiles((current) => current.map((file) => file.id === protectedFile.id ? protectedFile : file));
        setDocumentPinFile(null);
        setDocumentPin("");
        setDocumentPinError("");
        pulseSpace("secured", 1800);
        showToast(`${protectedFile.name} is protected with a PIN.`);
        return;
      }

      if (pinHash !== documentPinFile.pinHash) {
        setDocumentPinError("Incorrect PIN. Try again.");
        return;
      }
      const unlockedFile = documentPinFile;
      setDocumentPinFile(null);
      setDocumentPin("");
      setDocumentPinError("");
      setPreviewFile(unlockedFile);
      pulseSpace("secured", 1200);
    } catch (error) {
      setDocumentPinError(error instanceof Error ? error.message : "Could not verify this PIN.");
    }
  };

  const openTool = (tool: string) => {
    const aiTools = ["Summarize PDF", "Ask a document", "Extract tables", "Translate PDF"];
    if (aiTools.includes(tool)) {
      setAiTool(tool);
      setAiSelectedFileId("");
      setAiQuery("");
      setAiOutput("");
      setSelectedTool("");
      return;
    }
    // TODO: Connect malware/scan-only tools to the backend; do not report them as successful before a real result.
    if (tool === "OCR PDF") setSpaceMode("scanning");
    setSelectedTool(tool);
    setSelectedFileId("");
    setToolUploadName("");
    setToolUploading(false);
    setProcessing(false);
  };

  const handleToolUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!selected.length) return;
    setToolUploadName(selected[0].name);
    setToolUploading(true);
    addFiles(selected, "tool", false)
      .then((addedFiles) => {
        setSelectedFileId(String(addedFiles[0].id));
        setToolUploading(false);
        setToolUploadName(addedFiles[0].name);
      })
      .catch((error: unknown) => {
        setToolUploading(false);
        setToolUploadName("");
        pulseSpace("error", 1300);
        showToast(error instanceof Error ? error.message : "Could not save your file.");
      });
  };

  const handleAiUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!selected.length) return;
    setAiUploadName(selected[0].name);
    setAiUploading(true);
    setAiOutput("");
    addFiles(selected, "tool", false)
      .then((addedFiles) => {
        setAiSelectedFileId(String(addedFiles[0].id));
        setAiUploading(false);
        setAiUploadName(addedFiles[0].name);
      })
      .catch((error: unknown) => {
        setAiUploading(false);
        setAiUploadName("");
        setAiOutput(error instanceof Error ? error.message : "Could not upload the AI document.");
      });
  };

  const runAiTool = async () => {
    const source = files.find((file) => String(file.id) === aiSelectedFileId);
    if (!source?.stored) {
      showToast("Choose a document before running this AI tool.");
      return;
    }

    if (aiTool === "Translate PDF") {
      setAiOutput("Translation needs a configured SecureDocs AI/translation provider. This app cannot translate without the backend.");
      return;
    }

    setAiProcessing(true);
    setAiOutput("");
    try {
      const sourceBlob = await readDocument(source);
      if (!sourceBlob) throw new Error("The selected document is missing from browser storage.");
      const extracted = await convertDocument(sourceBlob, source.name, "PDF to text");
      const text = await extracted.blob.text();
      const clean = text.replace(/\s+/g, " ").trim();
      if (!clean) throw new Error("No readable text was found in this document.");

      if (aiTool === "Summarize PDF") {
        const sentences = clean
          .split(/(?<=[.!?])\s+/)
          .map((sentence) => sentence.trim())
          .filter((sentence) => sentence.length > 24);
        setAiOutput(
          sentences.slice(0, 6).join("\n\n") ||
            clean.slice(0, 1600),
        );
      } else if (aiTool === "Ask a document") {
        const question = aiQuery.trim();
        if (!question) throw new Error("Enter a question for this document.");
        const words = question
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, "")
          .split(/\s+/)
          .filter((word) => word.length > 3);
        const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
        const matches = lines
          .map((line) => ({
            line,
            score: words.reduce(
              (score, word) => score + (line.toLowerCase().includes(word) ? 1 : 0),
              0,
            ),
          }))
          .filter((item) => item.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 8);
        setAiOutput(
          matches.length
            ? `Relevant document text:\n\n${matches.map((item) => item.line).join("\n")}`
            : "I could not find an exact text match for this question. Try a shorter or more specific phrase.",
        );
      } else if (aiTool === "Extract tables") {
        const rows = text
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter((line) => line.includes("|") || /\s{2,}/.test(line))
          .slice(0, 30);
        setAiOutput(
          rows.length
            ? rows.join("\n")
            : "No table-like rows were detected. The PDF may be scanned or contain a complex layout.",
        );
      }
      pulseSpace("secured", 1200);
    } catch (error) {
      pulseSpace("error", 1300);
      setAiOutput(error instanceof Error ? error.message : "AI processing failed.");
    } finally {
      setAiProcessing(false);
    }
  };

  const runTool = async () => {
    const source = files.find((file) => String(file.id) === selectedFileId);
    if (!source?.stored) {
      showToast("Choose a file you uploaded to your library first.");
      return;
    }
    setProcessing(true);
    setSpaceMode("scanning");
    const shouldSaveResult = saveResultToLibrary;
    try {
      const sourceBlob = await readDocument(source);
      if (!sourceBlob) throw new Error("The saved file is missing from this browser. Upload it again to continue.");
      const result = await convertDocument(sourceBlob, source.name, selectedTool);
      let output: DocumentFile = {
        id: Date.now(),
        name: result.name,
        kind: result.kind,
        size: result.blob.size < 1024 * 1024
          ? `${Math.max(1, Math.round(result.blob.size / 1024))} KB`
          : `${(result.blob.size / (1024 * 1024)).toFixed(1)} MB`,
        updated: "Just now",
        folder: source.folder,
        color: result.kind === "PDF" ? "lavender" : result.kind === "DOCX" ? "blue" : "green",
        stored: true,
        source: shouldSaveResult ? "upload" : "converted",
      };
      if (shouldSaveResult) {
        if (authUser) {
          output = await uploadCloudDocument(
            result.blob,
            result.name,
            authUser.id,
            "upload",
            customFolders.includes(source.folder) ? source.folder : "Personal",
          );
        } else {
          await saveDocument(output, result.blob);
        }
        setFiles((current) => [output, ...current]);
        if (!authUser) {
          setDocumentPinFile(output);
          setDocumentPinMode("create");
          setDocumentPin("");
          setDocumentPinError("");
        }
        setShowDocumentLibrary(true);
        setActiveFolder("All files");
      }
      setSaveResultToLibrary(false);
      setQuery("");
      setSelectedTool("");
      setSelectedFileId("");
      setSection("Library");
      const url = URL.createObjectURL(result.blob);
      const link = window.document.createElement("a");
      link.href = url;
      link.download = result.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      pulseSpace("secured", 1800);
      showToast(
        shouldSaveResult
          ? `Converted and saved ${result.name} to your library.`
          : `Converted ${result.name}. Download complete.`,
      );
    } catch (error) {
      pulseSpace("error", 1300);
      showToast(error instanceof Error ? error.message : "Conversion failed. Your original file is unchanged.");
    } finally {
      setProcessing(false);
    }
  };

  const createFolder = async () => {
    const name = newFolderName.trim();
    if (!name) {
      showToast("Enter a folder name first.");
      return;
    }
    if (["All files", "Favorites", "Marketing", "Work", "Finance", "Legal", "Personal", ...customFolders].some((folder) => folder.toLowerCase() === name.toLowerCase())) {
      showToast("A folder with that name already exists.");
      return;
    }
    if (authUser) {
      try {
        await createCloudFolder(name);
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not create this folder.");
        return;
      }
    }
    setCustomFolders((current) => [...current, name]);
    setNewFolderName("");
    setIsNewFolderOpen(false);
    setActiveFolder(name);
    setSection("Library");
    setShowDocumentLibrary(true);
    setPlanetCount(Math.min(8, 5 + customFolders.length + 1));
  };

  const navItems: { label: Section; icon: typeof Folder }[] = [
    { label: "Library", icon: Folder },
    { label: "PDF tools", icon: LayoutGrid },
    { label: "Security", icon: Shield },
  ];

  const accountName: string =
    (typeof authUser?.user_metadata?.full_name === "string" && authUser.user_metadata.full_name) ||
    authUser?.email?.split("@")[0] ||
    firebaseUserName ||
    "Alex Morgan";
  const accountInitials = accountName
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part[0]?.toUpperCase())
    .join("") || "AM";

  const selectedToolFile = files.find(
    (file) => String(file.id) === selectedFileId,
  );

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <Logo />
          <button className="collapse-button" aria-label="Collapse sidebar"><ArrowLeftRight size={16} /></button>
        </div>
        <button className="workspace-switcher" onClick={() => {
          if (authUser) setIsAuthOpen(true);
          else router.push("/login");
        }}>
          <div className="workspace-avatar">{accountInitials.slice(0, 1)}</div>
          <span><strong>{accountName}</strong><small>{authUser || firebaseUserName ? "Personal workspace" : "Sign in to sync"}</small></span>
          <ChevronDown size={15} />
        </button>
        <LiquidButton className="upload-sidebar" onClick={() => fileInput.current?.click()}><Plus size={17} /> Upload files <span>⌘ U</span></LiquidButton>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          {navItems.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${section === label ? "active" : ""}`} onClick={() => {
              setSection(label);
              if (label === "Library") setShowDocumentLibrary(true);
            }}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
              {label === "PDF tools" && <span className="nav-count">24</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-label folder-label">YOUR FOLDERS <button aria-label="Create folder" onClick={() => setIsNewFolderOpen(true)}><Plus size={15} /></button></div>
        <nav className="folder-nav" aria-label="Folders">
          {["All files", "Favorites", "Marketing", "Work", "Finance", "Legal", "Personal", ...customFolders].map((folder, index) => (
            <button key={folder} className={`nav-item folder-item ${activeFolder === folder && section === "Library" ? "active" : ""}`} onClick={() => { setSection("Library"); setActiveFolder(folder); setShowDocumentLibrary(true); }}>
              {index < 2 ? index === 0 ? <Folder size={16} /> : <Star size={16} /> : <FolderClosed size={16} className={`folder-color folder-color-${index}`} />}
              <span>{folder}</span>{folder === "All files" && <span className="nav-count">18</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="storage-card">
          <div className="storage-heading"><HardDrive size={15} /><span>Storage</span><span className="storage-value">2.4 GB <em>/ 5 GB</em></span></div>
          <div className="storage-track"><span /></div>
          <button onClick={() => showToast("You’re already on the Pro plan")}>Upgrade plan <ArrowRight size={13} /></button>
        </div>
        <div className="sidebar-footer">
          <button className="nav-item" onClick={() => setIsHelpOpen(true)}><CircleHelp size={17} /><span>Help center</span></button>
          <button className="nav-item" onClick={() => setIsSettingsOpen(true)}><Settings2 size={17} /><span>Settings</span></button>
          <button className="profile-row" onClick={() => {
            if (authUser) setIsAuthOpen(true);
            else router.push("/login");
          }}><div className="profile-avatar">{accountInitials}</div><div><strong>{accountName}</strong><small>{authUser || firebaseUserName ? "SecureDocs account" : "Sign in"}</small></div><MoreHorizontal size={18} /></button>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="top-back-button"
              aria-label="Go back"
              onClick={() => {
                setSection("Library");
                setActiveFolder("All files");
                setShowDocumentLibrary(false);
              }}
            >
              <ArrowLeft size={15} />
            </button>
            <span>Workspace</span><ChevronRight size={14} /><strong>{section}</strong>{section === "Library" && activeFolder !== "All files" && <><ChevronRight size={14} /><strong>{activeFolder}</strong></>}
          </div>
          <div className="topbar-actions">
            <button
              className="theme-toggle"
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              onClick={() => {
                const nextTheme = theme === "light" ? "dark" : "light";
                setTheme(nextTheme);
                document.body.dataset.theme = nextTheme;
                window.localStorage.setItem("securedocs-theme", nextTheme);
              }}
            >
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            <button className="help-link" onClick={() => setIsHelpOpen(true)}><CircleHelp size={16} /> Help</button>
            <button className="notification-button" aria-label="Notifications" onClick={() => showToast("You’re all caught up")}><Bell size={17} /><span /></button>
            <button className="top-avatar" aria-label="Open account" onClick={() => {
              if (authUser) setIsAuthOpen(true);
              else router.push("/login");
            }}>{accountInitials}</button>
          </div>
        </header>

        <div className="content">
          {section === "Library" && (
            <>
              <div className="welcome-row">
                <div><div className="eyebrow"><span className="eyebrow-dot" /> YOUR PERSONAL WORKSPACE</div><h1>Good morning, Alex <span className="wave">✦</span></h1><p>Everything you need, right where you left it.</p></div>
                <div className="welcome-date"><Clock3 size={15} /> Tuesday, May 20</div>
              </div>

              <section className="hero-card">
                <div className="hero-copy">
                  <div className="hero-pill"><Sparkles size={13} /> YOUR DOCUMENTS, IN SYNC</div>
                  <h2>A little more organized.<br /><span>A lot more peace of mind.</span></h2>
                  <p>{authUser ? "Your documents are stored in your private account." : "Your files stay in this browser, ready whenever you are."}</p>
                  <LiquidButton className="hero-button" onClick={() => fileInput.current?.click()}><Upload size={15} /> Add a document <ArrowRight size={15} /></LiquidButton>
                </div>
                <div className="hero-art" aria-hidden="true">
                  <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
                  <div className="hero-doc hero-doc-back"><span /><span /><span /></div>
                  <div className="hero-doc hero-doc-front"><div className="hero-doc-mark"><ShieldCheck size={19} /></div><span /><span /><span className="hero-doc-line-short" /></div>
                  <div className="floating-lock"><LockKeyhole size={17} /></div>
                  <div className="floating-check"><Check size={15} /></div>
                </div>
                <div className="hero-footnote"><ShieldCheck size={13} /> {authUser ? "Stored privately in your account" : "Stored locally on this device"}</div>
              </section>

              <section className="stat-grid" aria-label="Workspace overview">
                <div className="stat-card"><div className="stat-icon stat-blue"><FileText size={17} /></div><div className="stat-label">Total documents</div><div className="stat-bottom"><strong>128</strong><span className="stat-trend"><ArrowUpRight size={13} /> 12%</span></div><small>vs. last month</small></div>
                <div className="stat-card"><div className="stat-icon stat-mint"><Cloud size={17} /></div><div className="stat-label">Storage used</div><div className="stat-bottom"><strong>2.4 <small>GB</small></strong><span className="stat-trend quiet">48% used</span></div><div className="mini-track"><span /></div></div>
                <div className="stat-card"><div className="stat-icon stat-violet"><Zap size={17} /></div><div className="stat-label">Tools this month</div><div className="stat-bottom"><strong>36</strong><span className="stat-trend"><ArrowUpRight size={13} /> 8%</span></div><small>vs. last month</small></div>
                <div className="stat-card"><div className="stat-icon stat-green"><ShieldCheck size={17} /></div><div className="stat-label">Security status</div><div className="stat-bottom"><strong className="secure-status">All secure</strong><CheckCircle2 size={17} className="secure-check" /></div><small>No issues detected</small></div>
              </section>

              <section className="quick-tools">
                <div className="section-heading"><div><h3>Quick tools</h3><p>Your go-to tools, one click away.</p></div><button className="text-link" onClick={() => setSection("PDF tools")}>Explore all tools <ArrowRight size={14} /></button></div>
                <div className="quick-tool-grid">
                  {[
                    { name: "Merge PDF", caption: "Combine files", icon: FileText, color: "quick-blue" },
                    { name: "Compress PDF", caption: "Make files smaller", icon: Zap, color: "quick-violet" },
                    { name: "Sign PDF", caption: "Sign with confidence", icon: CheckCircle2, color: "quick-green" },
                    { name: "Ask a document", caption: "Get answers, faster", icon: Sparkles, color: "quick-peach" },
                  ].map(({ name, caption, icon: Icon, color }) => <button key={name} className="quick-tool-card" onClick={() => openTool(name)}><div className={`quick-tool-icon ${color}`}><Icon size={18} /></div><span className="quick-tool-name">{name}</span><span className="quick-tool-caption">{caption}</span><ArrowUpRight className="quick-tool-arrow" size={15} /></button>)}
                </div>
              </section>

              {showDocumentLibrary && (
              <section className="documents-section">
                <div className="section-heading docs-heading"><div><h3>Recent documents</h3><p>Pick up right where you left off.</p></div><button className="view-all" onClick={() => { setActiveFolder("All files"); setShowDocumentLibrary(true); showToast("Showing all documents"); }}>View all <ArrowRight size={14} /></button></div>
                <div className="document-toolbar">
                  <div className="document-tabs"><button className="tab-active" onClick={() => setActiveFolder("All files")}>All files <span>18</span></button><button onClick={() => setActiveFolder("Favorites")}>Favorites <span>6</span></button><button onClick={() => showToast("Shared files are up to date")}>Shared with me <span>3</span></button></div>
                  <div className="file-controls">
                    <label className="search-field"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search files..." /><kbd>⌘ K</kbd></label>
                    <button className="filter-button" aria-label="Filter documents" onClick={() => showToast("Filters: PDF, Word, images, spreadsheets")}><Filter size={16} /></button>
                    <div className="view-toggle"><button className={!listView ? "selected" : ""} aria-label="Grid view" onClick={() => setListView(false)}><Grid2X2 size={15} /></button><button className={listView ? "selected" : ""} aria-label="List view" onClick={() => setListView(true)}><List size={16} /></button></div>
                  </div>
                </div>
                {filteredFiles.length === 0 ? <div className="empty-state">{query ? <Search size={23} /> : <FolderComponent className="empty-folder-art" color="blue" size="sm" aria-hidden="true" />}<strong>{query ? "No documents found" : "This folder is ready for documents"}</strong><span>{query ? "Try a different search or folder." : "Upload a file or move a document here."}</span></div> : listView ? (
                  <div className="file-list">
                    <div className="file-list-head"><span>Name</span><span>Folder</span><span>Last modified</span><span>Size</span><span /></div>
                    {filteredFiles.map((file) => <FileRow key={file.id} file={file} onOpen={openDocument} onStar={toggleStar} />)}
                  </div>
                ) : (
                  <div className="file-grid">
                    {filteredFiles.map((file) => <article key={file.id} className="document-card">
                      <button className="file-preview-button" onClick={() => openDocument(file)} aria-label={`Preview ${file.name}`}><FileArtwork file={file} /></button>
                      <div className="document-card-info"><div className="document-name-line"><button className="document-name" onClick={() => openDocument(file)}>{file.name}</button><button className={`icon-button card-star ${file.starred ? "is-starred" : ""}`} aria-label="Toggle favorite" onClick={() => toggleStar(file.id)}><Star size={15} fill={file.starred ? "currentColor" : "none"} /></button></div><div className="document-meta"><span><Folder size={12} /> {file.folder}</span><span>{file.size}</span></div></div>
                    </article>)}
                    <button className="add-document-card" onClick={() => fileInput.current?.click()}><span className="add-document-icon"><Plus size={20} /></span><strong>Add a document</strong><small>Drop it here or browse</small></button>
                  </div>
                )}
              </section>
              )}
            </>
          )}

          {section === "PDF tools" && (
            <div className="subpage">
              <div className="subpage-intro"><div className="eyebrow"><span className="eyebrow-dot" /> YOUR ALL-IN-ONE TOOLKIT</div><h1>Make more of every document.</h1><p>Simple, thoughtful tools for the files you work with every day.</p></div>
              <div className="tool-search-bar"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a tool, like “compress PDF”" /><kbd>⌘ K</kbd></div>
              <div className="category-pills">{["All tools", "Organize", "Optimize", "Convert", "Edit", "Protect", "AI tools"].map((category) => <button key={category} className={activeCategory === category ? "active" : ""} onClick={() => setActiveCategory(category)}>{category}</button>)}</div>
              <div className="tool-groups">
                {toolGroups.filter((group) => (activeCategory === "All tools" || group.name === activeCategory) && group.tools.some((tool) => tool.toLowerCase().includes(query.toLowerCase()))).map((group) => {
                  const GroupIcon = group.icon;
                  return <section className="tool-group" key={group.name}><div className="tool-group-heading"><div className={`tool-group-icon ${group.color}`}><GroupIcon size={18} /></div><div><h2>{group.name}</h2><p>{group.name === "AI tools" ? "Find insight in the files you already have." : `Everything you need to ${group.name.toLowerCase()} documents.`}</p></div><span>{group.tools.length} tools</span></div><div className="tool-card-grid">{group.tools.filter((tool) => tool.toLowerCase().includes(query.toLowerCase())).map((tool) => <button className="tool-card" key={tool} onClick={() => openTool(tool)}><span className={`tool-card-symbol ${group.color}`}><GroupIcon size={17} /></span><span><strong>{tool}</strong><small>Fast, secure, and easy to use</small></span><ArrowUpRight size={15} className="tool-card-arrow" /></button>)}</div></section>;
                })}
              </div>
            </div>
          )}

          {section === "Security" && (
            <div className="subpage">
              <div className="subpage-intro"><div className="eyebrow"><span className="eyebrow-dot" /> PRIVACY IS BUILT IN</div><h1>Your security, at a glance.</h1><p>Know what’s protected and stay in control of your documents.</p></div>
              <div className="security-banner"><div className="security-banner-icon"><ShieldCheck size={25} /></div><div><span>{authUser ? "PRIVATE CLOUD STORAGE" : "LOCAL-FIRST STORAGE"}</span><h2>{authUser ? "Your library syncs to your account." : "Your files stay on this device."}</h2><p>{authUser ? "Uploaded files are stored privately and linked to your account." : "This prototype does not upload, sync, or encrypt your documents."}</p></div><div className="security-score"><strong>{authUser ? "Private" : "Local"}</strong><span>{authUser ? "account storage" : "browser storage"}</span></div></div>
              <div className="security-grid">
                {[
                  { icon: HardDrive, title: "Browser storage", detail: "Documents stay locally; protected files require their PIN to open.", status: "Local", color: "blue" },
                  { icon: Shield, title: "Two-factor authentication", detail: "Account sign-in is a demo screen only.", status: "Preview", color: "violet" },
                  { icon: KeyRound, title: "Passkeys", detail: "Passkey sign-in is not connected yet.", status: "Preview", color: "mint" },
                  { icon: Activity, title: "Recent activity", detail: "Audit logging needs the backend.", status: "Preview", color: "peach" },
                ].map(({ icon: Icon, title, detail, status, color }) => <div className="security-card" key={title}><div className={`security-card-icon ${color}`}><Icon size={19} /></div><div><strong>{title}</strong><p>{detail}</p></div><button onClick={() => showToast(`${title}: ${status === "Active" ? "enabled" : "settings opened"}`)}>{status}{status === "Active" && <Check size={13} />}</button></div>)}
              </div>
              <div className="security-note"><ShieldCheck size={17} /><span><strong>{authUser ? "Cloud library." : "Local processing."}</strong> {authUser ? "Signed-in uploads use private cloud storage; conversions still run in your browser, and AI/translation are not connected." : "Conversions run in your browser; cloud storage and AI features are not connected."}</span><button onClick={() => showToast("Privacy details opened")}>Learn about privacy <ArrowRight size={14} /></button></div>
            </div>
          )}

          <footer className="page-footer"><span>© 2025 SecureDocs</span><span><ShieldCheck size={13} /> Thoughtfully secure, by design</span><button onClick={() => showToast("Privacy policy opened")}>Privacy</button><button onClick={() => showToast("Terms opened")}>Terms</button></footer>
        </div>
      </section>

      <input ref={fileInput} className="visually-hidden" type="file" multiple accept=".pdf,.doc,.docx,.odt,.ods,.odp,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.gif,.webp,.tiff,.heic,.txt,.rtf,.html,.epub,.zip" onChange={handleUpload} />
      <input ref={toolFileInput} className="visually-hidden" type="file" accept=".pdf,.docx,.jpg,.jpeg,.png,.txt" onChange={handleToolUpload} />
      <input ref={aiFileInput} className="visually-hidden" type="file" accept=".pdf,.docx,.txt" onChange={handleAiUpload} />

      {selectedTool && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedTool("");
        }}>
          <section className="tool-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <button className="modal-close" aria-label="Close dialog" onClick={() => setSelectedTool("")}><X size={18} /></button>
            <div className="modal-icon"><Sparkles size={21} /></div>
            <div className="modal-kicker">SECUREDOCS TOOLKIT</div>
            <h2 id="modal-title">{selectedTool}</h2>
            <p>Select a document to process. The result is downloaded automatically; choose separately whether to keep it in the library.</p>
            {toolUploading ? (
              <div className="tool-selected-file tool-file-uploading" role="status">
                <div className="tool-file-icon"><span className="spinner" /></div>
                <div><strong>{toolUploadName}</strong><span>Uploading document...</span></div>
              </div>
            ) : selectedToolFile ? (
              <div className="tool-selected-file">
                <div className="tool-file-icon"><FileText size={18} /></div>
                <div><strong>{selectedToolFile.name}</strong><span>{selectedToolFile.size} · Ready to process</span></div>
                <button
                  type="button"
                  aria-label="Remove selected document"
                  onClick={() => {
                    setSelectedFileId("");
                    setToolUploadName("");
                    setToolUploading(false);
                  }}
                ><X size={15} /></button>
              </div>
            ) : (
              <div className="modal-upload" onClick={() => toolFileInput.current?.click()}>
                <Upload size={18} /><strong>Choose a file</strong><span>PDF, DOCX, JPG, PNG, or TXT</span>
              </div>
            )}
            <label className="modal-file-select">
              <span>Or select from your library</span>
              <select value={selectedFileId} onChange={(event) => setSelectedFileId(event.target.value)}>
                <option value="">Select an uploaded document</option>
                {files.filter((file) =>
                  file.stored &&
                  file.source !== "tool" &&
                  file.source !== "converted",
                ).map((file) => <option value={file.id} key={file.id}>{file.name}</option>)}
              </select>
            </label>
            <label className="save-result-toggle">
              <input
                type="checkbox"
                checked={saveResultToLibrary}
                onChange={(event) => setSaveResultToLibrary(event.target.checked)}
              />
              <span><strong>Save result to library</strong><small>Off by default. The download is always available.</small></span>
            </label>
            <LiquidButton className="primary-button modal-run" disabled={processing} onClick={runTool}>
              {processing ? <><span className="spinner" /> Processing...</> : <>Convert <ArrowRight size={15} /></>}
            </LiquidButton>
            <div className="modal-trust"><LockKeyhole size={13} /> Your original file is always kept safe</div>
          </section>
        </div>
      )}

      {isNewFolderOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsNewFolderOpen(false); }}><section className="folder-modal" role="dialog" aria-modal="true" aria-labelledby="folder-modal-title"><button className="modal-close" aria-label="Close dialog" onClick={() => setIsNewFolderOpen(false)}><X size={18} /></button><div className="folder-modal-art"><FolderComponent color="blue" size="sm" /></div><div className="modal-kicker">A PLACE FOR EVERYTHING</div><h2 id="folder-modal-title">Create a folder</h2><p>Give your documents a tidy new home.</p><label className="folder-name-field"><span>Folder name</span><input autoFocus value={newFolderName} onChange={(event) => setNewFolderName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") createFolder(); }} placeholder="e.g. Client projects" /></label><LiquidButton className="primary-button folder-create-button" onClick={createFolder}>Create folder <ArrowRight size={15} /></LiquidButton></section></div>}

      {aiTool && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setAiTool("");
        }}>
          <section className="ai-modal" role="dialog" aria-modal="true" aria-labelledby="ai-modal-title">
            <button className="modal-close" aria-label="Close AI workspace" onClick={() => setAiTool("")}><X size={18} /></button>
            <div className="modal-icon"><Sparkles size={21} /></div>
            <div className="modal-kicker">SECUREDOCS AI WORKSPACE</div>
            <h2 id="ai-modal-title">{aiTool}</h2>
            <p>Use readable PDF text from a document. Cloud AI translation and generative providers are not simulated.</p>

            {aiUploading ? (
              <div className="tool-selected-file tool-file-uploading" role="status">
                <div className="tool-file-icon"><span className="spinner" /></div>
                <div><strong>{aiUploadName}</strong><span>Uploading document...</span></div>
              </div>
            ) : aiSelectedFileId ? (
              <div className="tool-selected-file">
                <div className="tool-file-icon"><FileText size={18} /></div>
                <div>
                  <strong>{aiUploadName || files.find((file) => String(file.id) === aiSelectedFileId)?.name}</strong>
                  <span>Document ready for AI processing</span>
                </div>
                <button
                  type="button"
                  aria-label="Remove selected AI document"
                  onClick={() => {
                    setAiSelectedFileId("");
                    setAiUploadName("");
                    setAiOutput("");
                  }}
                ><X size={15} /></button>
              </div>
            ) : (
              <button
                type="button"
                className="ai-upload-card"
                onClick={() => aiFileInput.current?.click()}
              >
                <span className="ai-upload-icon"><Upload size={20} /></span>
                <strong>Upload a document</strong>
                <small>PDF, DOCX, or TXT</small>
              </button>
            )}

            <label className="modal-file-select">
              <span>Select from your library</span>
              <select value={aiSelectedFileId} onChange={(event) => setAiSelectedFileId(event.target.value)}>
                <option value="">Select an uploaded document</option>
                {files.filter((file) =>
                  file.stored &&
                  file.source !== "tool" &&
                  file.source !== "converted",
                ).map((file) => <option value={file.id} key={file.id}>{file.name}</option>)}
              </select>
            </label>

            {aiTool === "Ask a document" && (
              <label className="ai-query">
                <span>Question</span>
                <input
                  value={aiQuery}
                  onChange={(event) => setAiQuery(event.target.value)}
                  placeholder="What would you like to know?"
                />
              </label>
            )}

            {aiOutput && (
              <div className="ai-output" role="status">
                <span>RESULT</span>
                <pre>{aiOutput}</pre>
              </div>
            )}

            <LiquidButton className="primary-button modal-run" disabled={aiProcessing} onClick={() => void runAiTool()}>
              {aiProcessing ? <><span className="spinner" /> Processing...</> : <>Run {aiTool} <ArrowRight size={15} /></>}
            </LiquidButton>
          </section>
        </div>
      )}

      {previewFile && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setPreviewFile(null);
        }}>
          <section className="preview-modal" role="dialog" aria-modal="true" aria-labelledby="preview-title">
            <div className="preview-modal-top">
              <div><span className="modal-kicker">DOCUMENT PREVIEW</span><h2 id="preview-title">{previewFile.name}</h2></div>
              <button className="modal-close" aria-label="Close preview" onClick={() => setPreviewFile(null)}><X size={18} /></button>
            </div>
            <div className="preview-stage">
              <FileArtwork file={previewFile} />
              <div className="preview-paper">
                <div className="preview-paper-title" /><div className="preview-paper-subtitle" />
                <div className="preview-paper-line" /><div className="preview-paper-line" />
                <div className="preview-paper-line short" /><div className="preview-paper-block" />
                <div className="preview-paper-line" /><div className="preview-paper-line short" />
              </div>
            </div>
            <div className="preview-modal-bottom">
              <span><LockKeyhole size={14} /> Private to you</span>
              <div>
                <button className="secondary-button" onClick={() => void downloadDocument(previewFile)}>
                  <ArrowDownToLine size={15} /> Download
                </button>
                <LiquidButton className="primary-button" onClick={() => {
                  const name = previewFile.name;
                  setPreviewFile(null);
                  openTool(`Edit ${name}`);
                }}>Open document <ArrowRight size={14} /></LiquidButton>
              </div>
            </div>
          </section>
        </div>
      )}

      {documentPinFile && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            setDocumentPinFile(null);
            setDocumentPin("");
            setDocumentPinError("");
          }
        }}>
          <section className="info-modal" role="dialog" aria-modal="true" aria-labelledby="document-pin-title">
            <button className="modal-close" aria-label="Close dialog" onClick={() => setDocumentPinFile(null)}><X size={18} /></button>
            <div className="auth-icon"><KeyRound size={22} /></div>
            <div className="modal-kicker">DOCUMENT SECURITY</div>
            <h2 id="document-pin-title">{documentPinMode === "create" ? "Protect this document" : "Enter document PIN"}</h2>
            <p>{documentPinMode === "create" ? `Set a 4–6 digit PIN for ${documentPinFile.name}.` : `Unlock ${documentPinFile.name} to view it.`}</p>
            <label className="pin-field">
              <span>Document PIN</span>
              <input
                type="password"
                inputMode="numeric"
                pattern="[0-9]{4,6}"
                maxLength={6}
                value={documentPin}
                onChange={(event) => {
                  setDocumentPin(event.target.value.replace(/\D/g, ""));
                  setDocumentPinError("");
                }}
                placeholder="4–6 digits"
                autoFocus
                onKeyDown={(event) => {
                  if (event.key === "Enter") void submitDocumentPin();
                }}
              />
            </label>
            {documentPinError && <div className="auth-message document-pin-error">{documentPinError}</div>}
            <LiquidButton className="primary-button auth-submit" onClick={() => void submitDocumentPin()}>
              <LockKeyhole size={15} /> {documentPinMode === "create" ? "Protect document" : "Unlock document"}
            </LiquidButton>
            {documentPinMode === "create" && <button className="pin-skip" onClick={() => setDocumentPinFile(null)}>Skip for now</button>}
          </section>
        </div>
      )}

      {isHelpOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsHelpOpen(false); }}>
          <section className="info-modal" role="dialog" aria-modal="true" aria-labelledby="help-title">
            <button className="modal-close" aria-label="Close dialog" onClick={() => setIsHelpOpen(false)}><X size={18} /></button>
            <div className="auth-icon"><CircleHelp size={22} /></div>
            <div className="modal-kicker">SECUREDOCS HELP</div>
            <h2 id="help-title">How can we help?</h2>
            <div className="help-list">
              <button onClick={() => { setIsHelpOpen(false); setSection("Library"); }}><Folder size={17} /><span><strong>Manage documents</strong><small>Upload, search, favorite, and organize files.</small></span></button>
              <button onClick={() => { setIsHelpOpen(false); setSection("PDF tools"); }}><Settings2 size={17} /><span><strong>Use PDF tools</strong><small>Convert and process supported document formats.</small></span></button>
              <button onClick={() => { setIsHelpOpen(false); setSection("Security"); }}><ShieldCheck size={17} /><span><strong>Security overview</strong><small>Review privacy and protection settings.</small></span></button>
            </div>
          </section>
        </div>
      )}

      {isSettingsOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsSettingsOpen(false); }}>
          <section className="info-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
            <button className="modal-close" aria-label="Close dialog" onClick={() => setIsSettingsOpen(false)}><X size={18} /></button>
            <div className="auth-icon"><Settings2 size={22} /></div>
            <div className="modal-kicker">WORKSPACE SETTINGS</div>
            <h2 id="settings-title">Settings</h2>
            <div className="settings-list">
              <button onClick={() => {
                if (authUser) setIsAuthOpen(true);
                else router.push("/login");
              }}><span><strong>Account</strong><small>Sign in or manage your SecureDocs account.</small></span><ChevronRight size={16} /></button>
              <button onClick={() => { setIsSettingsOpen(false); setSection("Security"); }}><span><strong>Privacy & security</strong><small>Review local storage and document protection.</small></span><ChevronRight size={16} /></button>
              <button onClick={() => showToast("Document storage is set to this browser")}><span><strong>Storage</strong><small>Current storage: this browser profile.</small></span><ChevronRight size={16} /></button>
              <button onClick={() => {
                const next = !reduceTransparency;
                setReduceTransparency(next);
                document.body.classList.toggle("reduce-transparency", next);
                window.localStorage.setItem("securedocs-reduce-transparency", String(next));
                showToast(next ? "Reduced transparency enabled" : "Glass transparency enabled");
              }}><span><strong>Reduce transparency</strong><small>{reduceTransparency ? "Solid surfaces are enabled." : "Glass surfaces are enabled."}</small></span><ChevronRight size={16} /></button>
            </div>
          </section>
        </div>
      )}

      <AuthModal
        open={isAuthOpen}
        user={authUser}
        onClose={() => setIsAuthOpen(false)}
        onUserChange={updateAuthUser}
      />

      {toast && <div className="toast-message" role="status"><CheckCircle2 size={17} />{toast}<button aria-label="Dismiss notification" onClick={() => setToast("")}><X size={14} /></button></div>}
    </main>
  );
}
