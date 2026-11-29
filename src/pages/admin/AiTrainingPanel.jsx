import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Download,
  Loader2,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useToast } from "../../components/common";
import aiApi from "../../services/aiApi";
import { extractApiError } from "../../services/api";

const CATEGORY_LABELS = {
  wedding_etiquette: "Nghi lễ & Ngân sách",
  everweb_guide: "Hướng dẫn EverWeb",
  pricing: "Gói dịch vụ",
  faq: "Hỏi đáp (FAQ)",
  custom: "Kiến thức bổ sung",
};

export default function AiTrainingPanel() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState("knowledge");
  const [loading, setLoading] = useState(true);

  // Prompt versions
  const [prompts, setPrompts] = useState([]);
  const [promptMode, setPromptMode] = useState("owner");
  const [newPromptContent, setNewPromptContent] = useState("");
  const [savingPrompt, setSavingPrompt] = useState(false);

  // RAG knowledge docs
  const [docs, setDocs] = useState([]);
  const [docForm, setDocForm] = useState({
    title: "",
    category: "custom",
    mode: "all",
    keywords: "",
    content: "",
  });
  const [savingDoc, setSavingDoc] = useState(false);

  // RAG search preview & live AI test
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState(null);
  const [testMode, setTestMode] = useState("owner");
  const [testPrompt, setTestPrompt] = useState("");
  const [testingAi, setTestingAi] = useState(false);
  const [testReply, setTestReply] = useState(null);

  const refreshData = useCallback(async () => {
    try {
      const [promptRows, docRows] = await Promise.all([
        aiApi.listPrompts(),
        aiApi.listKnowledge(),
      ]);
      setPrompts(promptRows);
      setDocs(docRows);
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    Promise.all([aiApi.listPrompts(), aiApi.listKnowledge()])
      .then(([promptRows, docRows]) => {
        if (!active) return;
        setPrompts(promptRows);
        setDocs(docRows);
      })
      .catch((err) => {
        if (active) toast.error(extractApiError(err).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const handleSavePrompt = async (e) => {
    e.preventDefault();
    if (!newPromptContent.trim()) return;
    setSavingPrompt(true);
    try {
      await aiApi.createPrompt({
        mode: promptMode,
        content: newPromptContent.trim(),
        activate: true,
      });
      toast.success("Đã lưu và kích hoạt phiên bản prompt mới.");
      setNewPromptContent("");
      await refreshData();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setSavingPrompt(false);
    }
  };

  const handleActivatePrompt = async (id) => {
    try {
      await aiApi.activatePrompt(id);
      toast.success("Đã chuyển phiên bản prompt đang hoạt động.");
      await refreshData();
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleCreateDoc = async (e) => {
    e.preventDefault();
    if (!docForm.title.trim() || !docForm.content.trim()) return;
    setSavingDoc(true);
    try {
      const created = await aiApi.createKnowledge(docForm);
      setDocs((prev) => [created, ...prev]);
      setDocForm({
        title: "",
        category: "custom",
        mode: "all",
        keywords: "",
        content: "",
      });
      toast.success("Đã nạp tri thức mới vào kho RAG cho AI.");
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setSavingDoc(false);
    }
  };

  const handleToggleDoc = async (doc) => {
    try {
      const updated = await aiApi.updateKnowledge(doc.id, {
        is_active: !doc.is_active,
      });
      setDocs((prev) => prev.map((d) => (d.id === doc.id ? updated : d)));
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleDeleteDoc = async (id) => {
    try {
      await aiApi.deleteKnowledge(id);
      setDocs((prev) => prev.filter((d) => d.id !== id));
      toast.success("Đã xóa tài liệu tri thức.");
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleTestSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    try {
      const matches = await aiApi.searchKnowledge(searchQuery.trim(), promptMode);
      setSearchResults(matches);
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleTestAi = async (e) => {
    e.preventDefault();
    if (!testPrompt.trim()) return;
    setTestingAi(true);
    try {
      const res = await aiApi.chat({
        message: testPrompt.trim(),
        mode: testMode,
      });
      setTestReply(res?.data || null);
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setTestingAi(false);
    }
  };

  const handleDownloadJsonl = async () => {
    try {
      const data = await aiApi.exportTrainingJsonl();
      const blob = new Blob([data?.jsonl || ""], {
        type: "application/jsonl;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "everweb-ai-training-dataset.jsonl";
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Đã xuất ${data?.totalSamples || 0} mẫu hội thoại (.jsonl).`);
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const filteredPrompts = prompts.filter((p) => p.mode === promptMode);
  const activePrompt = filteredPrompts.find((p) => p.is_active);

  return (
    <section
      id="ai-training-center"
      className="rounded-2xl border border-[#EAE3D8] bg-white p-6 shadow-xs space-y-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#F3ECE1] pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FBF5EA] text-[#A67C37]">
            <Sparkles size={20} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#2C2117]">
              Trung tâm Huấn luyện EverWeb AI
            </h2>
            <p className="text-xs text-[#7D6D5E]">
              Quản lý System Prompt theo vai trò, nạp Kho tri thức RAG trên Neon DB và xuất dữ liệu Fine-tune (.jsonl).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "knowledge", label: `Kho tri thức RAG (${docs.length})` },
            { id: "prompts", label: `System Prompt (${prompts.length})` },
            { id: "test", label: "Kiểm thử & Xuất JSONL" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                activeTab === tab.id
                  ? "bg-[#2C2117] text-white"
                  : "bg-[#FAF6F0] text-[#7D6D5E] hover:bg-[#F1E8DA]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-10 text-xs text-[#7D6D5E] gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Đang tải dữ liệu huấn luyện từ Neon DB...</span>
        </div>
      ) : activeTab === "knowledge" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleCreateDoc} className="lg:col-span-5 space-y-3 rounded-xl bg-[#FCFBF8] border border-[#EFE7DA] p-4">
            <h3 className="text-sm font-bold text-[#2C2117] flex items-center gap-1.5">
              <Plus size={15} className="text-[#A67C37]" />
              Nạp kiến thức mới cho Chatbot
            </h3>
            <input
              type="text"
              placeholder="Tiêu đề kiến thức (VD: Quy định giờ đón khách tiệc tối)"
              value={docForm.title}
              onChange={(e) => setDocForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-lg border border-[#E5DCCF] bg-white px-3 py-2 text-xs outline-none focus:border-[#A67C37]"
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={docForm.category}
                onChange={(e) => setDocForm((p) => ({ ...p, category: e.target.value }))}
                className="rounded-lg border border-[#E5DCCF] bg-white px-2.5 py-2 text-xs outline-none"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <select
                value={docForm.mode}
                onChange={(e) => setDocForm((p) => ({ ...p, mode: e.target.value }))}
                className="rounded-lg border border-[#E5DCCF] bg-white px-2.5 py-2 text-xs outline-none"
              >
                <option value="all">Cả Chủ tiệc & Khách mời</option>
                <option value="owner">Chỉ Chủ tiệc (owner)</option>
                <option value="guest">Chỉ Khách mời (guest)</option>
              </select>
            </div>
            <input
              type="text"
              placeholder="Từ khóa tìm kiếm (VD: gio don khach gui xe dresscode)"
              value={docForm.keywords}
              onChange={(e) => setDocForm((p) => ({ ...p, keywords: e.target.value }))}
              className="w-full rounded-lg border border-[#E5DCCF] bg-white px-3 py-2 text-xs outline-none focus:border-[#A67C37]"
            />
            <textarea
              rows={4}
              placeholder="Nội dung câu trả lời hoặc quy chuẩn mà AI cần nắm..."
              value={docForm.content}
              onChange={(e) => setDocForm((p) => ({ ...p, content: e.target.value }))}
              className="w-full rounded-lg border border-[#E5DCCF] bg-white px-3 py-2 text-xs outline-none focus:border-[#A67C37]"
              required
            />
            <button
              type="submit"
              disabled={savingDoc}
              className="w-full rounded-lg bg-[#2C2117] py-2 text-xs font-semibold text-white hover:bg-[#3E3024] transition disabled:opacity-50 cursor-pointer"
            >
              {savingDoc ? "Đang lưu..." : "Lưu vào Kho tri thức RAG"}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <form onSubmit={handleTestSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#9C8B7A] absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Thử nhập câu hỏi để xem RAG sẽ rút ra kiến thức nào..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-lg border border-[#E5DCCF] pl-8 pr-3 py-2 text-xs outline-none focus:border-[#A67C37]"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg border border-[#E5DCCF] bg-[#FAF6F0] px-3 py-2 text-xs font-semibold text-[#5E4A36] hover:bg-[#F1E8DA] cursor-pointer"
              >
                Kiểm tra RAG
              </button>
            </form>

            {Array.isArray(searchResults) && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs space-y-1">
                <p className="font-bold text-emerald-800">
                  Kết quả truy xuất RAG ({searchResults.length} đoạn khớp):
                </p>
                {searchResults.length === 0 ? (
                  <p className="text-emerald-700">Chưa có tài liệu nào khớp từ khóa này.</p>
                ) : (
                  searchResults.map((r) => (
                    <p key={r.id} className="text-emerald-900">
                      • <strong>{r.title}</strong> (điểm khớp: {r.score})
                    </p>
                  ))
                )}
              </div>
            )}

            <div className="max-h-96 overflow-y-auto space-y-2.5 pr-1">
              {docs.map((doc) => (
                <div
                  key={doc.id}
                  className={`rounded-xl border p-3.5 text-xs transition ${
                    doc.is_active
                      ? "border-[#EAE3D8] bg-white"
                      : "border-stone-200 bg-stone-50 opacity-65"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-[#2C2117]">{doc.title}</span>
                        <span className="rounded-full bg-[#FAF6F0] border border-[#EAE3D8] px-2 py-0.5 text-[10px] text-[#8C7A68]">
                          {CATEGORY_LABELS[doc.category] || doc.category}
                        </span>
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] text-stone-600">
                          {doc.mode}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[#5E4A36] leading-relaxed">{doc.content}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleDoc(doc)}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold cursor-pointer ${
                          doc.is_active
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-stone-200 text-stone-600"
                        }`}
                      >
                        {doc.is_active ? "Đang bật" : "Đã tắt"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDoc(doc.id)}
                        className="p-1.5 text-stone-400 hover:text-rose-600 cursor-pointer"
                        title="Xóa"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : activeTab === "prompts" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#7D6D5E]">Chế độ huấn luyện:</span>
            {[
              { id: "owner", label: "Chủ tiệc (Cặp đôi)" },
              { id: "guest", label: "Khách mời công khai" },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPromptMode(m.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                  promptMode === m.id
                    ? "border-[#A67C37] bg-[#FBF5EA] text-[#7A5622]"
                    : "border-[#EAE3D8] bg-white text-[#7D6D5E]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {activePrompt && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                <CheckCircle2 size={15} />
                <span>Prompt đang hoạt động (Phiên bản v{activePrompt.version} · {activePrompt.mode})</span>
              </div>
              <p className="mt-1.5 text-emerald-900 whitespace-pre-wrap">{activePrompt.content}</p>
            </div>
          )}

          <form onSubmit={handleSavePrompt} className="space-y-2.5">
            <label className="block text-xs font-semibold text-[#2C2117]">
              Thêm chỉ dẫn huấn luyện mới cho chế độ "{promptMode}" (tự động nâng version & kích hoạt):
            </label>
            <textarea
              rows={3}
              placeholder="Ví dụ: Luôn nhắc cặp đôi chuẩn bị quỹ dự phòng 10%, ưu tiên tư vấn các gói EverWeb phù hợp với số khách..."
              value={newPromptContent}
              onChange={(e) => setNewPromptContent(e.target.value)}
              className="w-full rounded-xl border border-[#E5DCCF] bg-[#FCFBF8] p-3 text-xs outline-none focus:border-[#A67C37]"
              required
            />
            <button
              type="submit"
              disabled={savingPrompt}
              className="rounded-lg bg-[#2C2117] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3E3024] disabled:opacity-50 cursor-pointer"
            >
              {savingPrompt ? "Đang lưu..." : "Lưu phiên bản Prompt mới & Kích hoạt"}
            </button>
          </form>

          <div className="space-y-2">
            <p className="text-xs font-bold text-[#7D6D5E]">Lịch sử phiên bản ({filteredPrompts.length}):</p>
            {filteredPrompts.map((p) => (
              <div
                key={p.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-[#EAE3D8] p-3 text-xs"
              >
                <div>
                  <span className="font-bold text-[#2C2117]">v{p.version}</span>
                  <span className="ml-2 text-[#7D6D5E]">{p.content}</span>
                </div>
                {p.is_active ? (
                  <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    Đang chạy
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleActivatePrompt(p.id)}
                    className="shrink-0 rounded-full border border-[#E5DCCF] px-2.5 py-0.5 text-[10px] font-semibold text-[#7A5622] hover:bg-[#FBF5EA] cursor-pointer"
                  >
                    Kích hoạt
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-xl border border-[#EFE7DA] bg-[#FCFBF8] p-4 space-y-3">
            <h3 className="text-sm font-bold text-[#2C2117] flex items-center gap-1.5">
              <BookOpen size={15} className="text-[#A67C37]" />
              Xuất Dataset Fine-tune (.jsonl)
            </h3>
            <p className="text-xs text-[#7D6D5E] leading-relaxed">
              Xuất toàn bộ tri thức RAG đang bật và lịch sử hội thoại thực tế thành tệp `.jsonl` chuẩn OpenAI / LoRA để huấn luyện mô hình riêng khi cần.
            </p>
            <button
              type="button"
              onClick={handleDownloadJsonl}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2C2117] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3E3024] cursor-pointer"
            >
              <Download size={14} />
              <span>Tải everweb-ai-training-dataset.jsonl</span>
            </button>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <form onSubmit={handleTestAi} className="flex flex-col sm:flex-row gap-2">
              <select
                value={testMode}
                onChange={(e) => setTestMode(e.target.value)}
                className="rounded-lg border border-[#E5DCCF] bg-white px-3 py-2 text-xs outline-none"
              >
                <option value="owner">Test chế độ Chủ tiệc</option>
                <option value="guest">Test chế độ Khách mời</option>
              </select>
              <input
                type="text"
                placeholder="Nhập câu hỏi kiểm thử kiến thức vừa nạp..."
                value={testPrompt}
                onChange={(e) => setTestPrompt(e.target.value)}
                className="flex-1 rounded-lg border border-[#E5DCCF] px-3 py-2 text-xs outline-none focus:border-[#A67C37]"
              />
              <button
                type="submit"
                disabled={testingAi}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#A67C37] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8D662A] disabled:opacity-50 cursor-pointer"
              >
                {testingAi ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                <span>Gửi thử</span>
              </button>
            </form>

            {testReply && (
              <div className="rounded-xl border border-[#EAE3D8] bg-[#FCFBF8] p-4 space-y-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#7D6D5E]">
                  <span>Model: <strong>{testReply.model}</strong></span>
                  <span>•</span>
                  <span>Prompt DB: <strong>v{testReply.promptVersion || 0}</strong></span>
                  <span>•</span>
                  <span>Đoạn RAG đã dùng: <strong>{testReply.ragUsedCount || 0}</strong></span>
                </div>
                <div className="text-[#2C2117] whitespace-pre-wrap leading-relaxed">
                  {testReply.reply}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

