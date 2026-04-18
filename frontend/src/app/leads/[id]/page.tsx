"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import {
  STATUS_CONFIG, SOURCES, LOST_REASONS, formatDate, formatDateTime, formatCurrency, getInitials,
} from "@/lib/utils";
import {
  ArrowLeft, Phone, Mail, MapPin, Briefcase, DollarSign, Calendar,
  MessageSquare, PhoneCall, CheckSquare, Upload, FileText, Clock,
  UserPlus, Check, X, Send, ChevronDown, Download, Trash2,
  Activity, Plus, User, Edit2, Languages, Eye
} from "lucide-react";
import { LostReasonModal } from "@/components/modals/LostReasonModal";
import { EditLeadModal } from "@/components/modals/EditLeadModal";

export default function LeadDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const [lead, setLead] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("timeline");
  const [salespersons, setSalespersons] = useState<any[]>([]);
  const [assignToId, setAssignToId] = useState("");
  const [noteText, setNoteText] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [quickAction, setQuickAction] = useState<string | null>(null);
  const [callNote, setCallNote] = useState("");
  const [lostModalLeadId, setLostModalLeadId] = useState("");
  const [editingLead, setEditingLead] = useState<any>(null);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [pdfPreviewName, setPdfPreviewName] = useState<string>("");

  const fetchLead = useCallback(async () => {
    try {
      const res = await api.get(`/leads/${params.id}`);
      setLead(res.data);
    } catch {
      router.push("/leads");
    } finally {
      setLoading(false);
    }
  }, [params.id, router]);

  useEffect(() => {
    fetchLead();
    if (isAdmin) {
      api.get("/users/salespersons").then((r) => setSalespersons(r.data)).catch(() => {});
    }
  }, [fetchLead, isAdmin]);

  const handleStatusChange = async (newStatus: string) => {
    if (newStatus === "LOST") {
      setLostModalLeadId(params.id as string);
      return;
    }
    await api.put(`/leads/${params.id}`, { status: newStatus });
    fetchLead();
  };

  const handleDeleteLead = async () => {
    if (!confirm("Are you sure you want to delete this lead?")) return;
    try {
      await api.delete(`/leads/${params.id}`);
      router.push("/leads");
    } catch (error) {
      console.error("Error deleting lead:", error);
    }
  };

  const handleLostSuccess = (leadId: string, reason: string) => {
    fetchLead();
  };

  const handleAssign = async () => {
    if (!assignToId) return;
    try {
      await api.post("/assignments", { leadId: params.id, assignedToId: assignToId });
      setAssignToId("");
      fetchLead();
    } catch (error) {
      console.error("Error assigning:", error);
    }
  };

  const handleAcceptAssignment = async (assignmentId: string) => {
    await api.patch(`/assignments/${assignmentId}/accept`);
    fetchLead();
  };

  const handleRejectAssignment = async (assignmentId: string) => {
    const reason = prompt("Reason for rejection:");
    if (!reason) return;
    await api.patch(`/assignments/${assignmentId}/reject`, { reason });
    fetchLead();
  };

  const handleUnassign = async () => {
    if (!confirm("Are you sure you want to unassign this salesperson? The lead will be returned to the global queue.")) return;
    try {
      await api.post("/assignments/unassign", { leadId: params.id });
      fetchLead();
    } catch (error) {
      console.error("Error unassigning:", error);
    }
  };

  const handleAddNote = async () => {
    if (!noteText.trim()) return;
    await api.post("/notes", { content: noteText, leadId: params.id as string });
    setNoteText("");
    fetchLead();
  };

  const handleLogCall = async () => {
    if (!callNote.trim()) return;
    await api.post("/activities", {
      type: "CALL",
      title: "Call logged",
      description: callNote,
      leadId: params.id,
    });
    setCallNote("");
    setQuickAction(null);
    fetchLead();
  };

  const handleCreateTask = async () => {
    if (!taskTitle.trim()) return;
    await api.post("/tasks", {
      title: taskTitle,
      leadId: params.id,
      assignedToId: lead?.assignedToId || user?.id,
      dueDate: taskDueDate || undefined,
    });
    setTaskTitle("");
    setTaskDueDate("");
    setQuickAction(null);
    fetchLead();
  };

  const handleToggleTask = async (taskId: string, currentStatus: string) => {
    await api.put(`/tasks/${taskId}`, {
      status: currentStatus === "pending" ? "completed" : "pending",
    });
    fetchLead();
  };

  const handleUploadQuotation = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("leadId", params.id as string);
    try {
      await api.post("/quotations/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      fetchLead();
    } catch (error) {
      console.error("Upload error:", error);
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "CREATED": return <Plus className="h-3.5 w-3.5" />;
      case "STATUS_CHANGE": return <Activity className="h-3.5 w-3.5" />;
      case "ASSIGNMENT": return <UserPlus className="h-3.5 w-3.5" />;
      case "NOTE": return <MessageSquare className="h-3.5 w-3.5" />;
      case "CALL": return <PhoneCall className="h-3.5 w-3.5" />;
      case "TASK": return <CheckSquare className="h-3.5 w-3.5" />;
      case "QUOTATION": return <FileText className="h-3.5 w-3.5" />;
      case "FILE_UPLOAD": return <Upload className="h-3.5 w-3.5" />;
      default: return <Clock className="h-3.5 w-3.5" />;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case "CREATED": return "#00c875";
      case "STATUS_CHANGE": return "#6161ff";
      case "ASSIGNMENT": return "#a25ddc";
      case "NOTE": return "#579bfc";
      case "CALL": return "#fdab3d";
      case "TASK": return "#ff642e";
      case "QUOTATION": return "#e2445c";
      default: return "#a1a1b5";
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 bg-gray-200 rounded" />
          <div className="grid grid-cols-3 gap-6">
            <div className="col-span-1 h-96 bg-white rounded-xl" />
            <div className="col-span-2 h-96 bg-white rounded-xl" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!lead) return null;

  const pendingAssignment = lead.assignments?.find((a: any) => a.status === "pending" && a.assignedToId === user?.id);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => router.back()} className="p-2 rounded-lg hover:bg-white text-[#676879] transition-colors">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-[#323338]">{lead.customerName}</h1>
              <p className="text-sm text-[#676879] mt-0.5">{lead.projectType || "No project type"} • {lead.location || "No location"}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {isAdmin && (
              <div className="flex items-center gap-2 mr-2">
                <button
                  onClick={() => setEditingLead(lead)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#e6e9ef] text-sm font-medium text-[#676879] hover:text-[#6161ff] hover:border-[#6161ff] transition-colors"
                >
                  <Edit2 className="h-4 w-4" /> Edit
                </button>
                <button
                  onClick={handleDeleteLead}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#e6e9ef] text-sm font-medium text-[#676879] hover:text-[#df2f4a] hover:border-[#df2f4a] transition-colors"
                >
                  <Trash2 className="h-4 w-4" /> Delete
                </button>
              </div>
            )}
            
            {/* Status Selector */}
            <select
              value={lead.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="rounded-full px-4 py-2 text-sm font-semibold border-0 cursor-pointer"
              style={{ background: STATUS_CONFIG[lead.status]?.bg, color: STATUS_CONFIG[lead.status]?.color }}
            >
              {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Pending Assignment Blocker */}
        {pendingAssignment ? (
          <div className="rounded-xl border border-[#e6e9ef] bg-white p-16 flex flex-col items-center justify-center animate-fadeIn text-center shadow-sm">
            <div className="h-20 w-20 bg-gradient-to-br from-[#6161ff]/10 to-[#7c4dff]/10 text-[#6161ff] flex items-center justify-center rounded-full mb-6 relative">
              <div className="absolute inset-0 bg-[#6161ff] blur-xl opacity-20 rounded-full"></div>
              <UserPlus className="h-10 w-10 relative z-10" />
            </div>
            <h2 className="text-2xl font-bold text-[#323338] mb-2">Pending Lead Assignment</h2>
            <p className="text-[#676879] max-w-md mb-8 leading-relaxed">
              You have been assigned this new lead! You must explicitly accept the assignment before the system will unlock the customer contact details and history for you.
            </p>
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={() => handleAcceptAssignment(pendingAssignment.id)}
                className="flex items-center gap-2 px-8 py-3.5 rounded-xl bg-[#00c875] text-white text-base font-semibold hover:bg-[#00b468] transition-all hover:scale-105 shadow-xl shadow-[#00c875]/20 focus:ring-4 focus:ring-[#00c875]/20"
              >
                <Check className="h-5 w-5" /> Accept Lead
              </button>
              <button
                onClick={() => handleRejectAssignment(pendingAssignment.id)}
                className="flex items-center gap-2 px-8 py-3.5 rounded-xl bg-white border-2 border-[#e6e9ef] text-[#df2f4a] hover:border-[#df2f4a] hover:bg-[#fde8ec] text-base font-semibold transition-all focus:ring-4 focus:ring-[#df2f4a]/20"
              >
                <X className="h-5 w-5" /> Reject
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Lead Info */}
          <div className="space-y-6">
            {/* Info Card */}
            <div className="rounded-xl bg-white border border-[#e6e9ef] p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-[#323338] mb-4">Lead Information</h3>
              <div className="space-y-3.5">
                <InfoRow icon={<User className="h-4 w-4" />} label="Customer" value={lead.customerName} />
                <InfoRow icon={<Phone className="h-4 w-4" />} label="Phone" value={lead.phone} />
                {lead.email && <InfoRow icon={<Mail className="h-4 w-4" />} label="Email" value={lead.email} />}
                {lead.projectType && <InfoRow icon={<Briefcase className="h-4 w-4" />} label="Project" value={lead.projectType} />}
                {lead.location && <InfoRow icon={<MapPin className="h-4 w-4" />} label="Location" value={lead.location} />}
                <InfoRow icon={<DollarSign className="h-4 w-4" />} label="Budget" value={formatCurrency(lead.budget)} />
                <InfoRow icon={<Calendar className="h-4 w-4" />} label="Inquiry Date" value={formatDate(lead.inquiryDate)} />
                <InfoRow icon={<Activity className="h-4 w-4" />} label="Source" value={SOURCES[lead.source] || lead.source} />
                <InfoRow 
                  icon={<Languages className="h-4 w-4" />} 
                  label="Languages" 
                  value={lead.languages?.length > 0 ? lead.languages.join(", ") : "None specified"} 
                />
                {lead.lostReason && (
                  <InfoRow icon={<X className="h-4 w-4 text-[#df2f4a]" />} label="Lost Reason" value={LOST_REASONS[lead.lostReason]} color="#df2f4a" />
                )}
              </div>
            </div>

            {/* Assignment */}
            <div className="rounded-xl bg-white border border-[#e6e9ef] p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-[#323338] mb-4">Assignment</h3>
              {lead.assignedTo ? (
                <div className="flex items-center justify-between mb-3 border border-[#e6e9ef] rounded-lg p-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-[#6161ff] to-[#7c4dff] flex items-center justify-center text-white text-sm font-bold">
                      {getInitials(lead.assignedTo.firstName, lead.assignedTo.lastName)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#323338]">{lead.assignedTo.firstName} {lead.assignedTo.lastName}</p>
                      <p className="text-xs text-[#a1a1b5]">{lead.assignedTo.email}</p>
                    </div>
                  </div>
                  {isAdmin && (
                    <button
                      onClick={handleUnassign}
                      className="text-xs font-semibold text-[#df2f4a] bg-white border border-[#df2f4a] hover:bg-[#fde8ec] px-2.5 py-1.5 rounded transition-colors"
                    >
                      Unassign
                    </button>
                  )}
                </div>
              ) : (
                <p className="text-sm text-[#a1a1b5] mb-3">No one assigned</p>
              )}
              {isAdmin && (
                <div className="flex gap-2 mt-3">
                  <select
                    value={assignToId}
                    onChange={(e) => setAssignToId(e.target.value)}
                    className="flex-1 rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Select salesperson</option>
                    {salespersons.map((sp: any) => (
                      <option key={sp.id} value={sp.id}>{sp.firstName} {sp.lastName}</option>
                    ))}
                  </select>
                  <button
                    onClick={handleAssign}
                    disabled={!assignToId}
                    className="px-3 py-2 rounded-lg bg-[#6161ff] text-white text-sm font-medium disabled:opacity-40 hover:bg-[#5050e6] transition-colors"
                  >
                    <UserPlus className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Assignment History */}
              {lead.assignments?.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-xs text-[#a1a1b5] font-medium uppercase tracking-wider">History</p>
                  {lead.assignments.map((a: any) => (
                    <div key={a.id} className="flex items-center justify-between text-sm py-1.5 border-b border-[#f6f7fb] last:border-0">
                      <span className="text-[#676879]">{a.assignedTo?.firstName} {a.assignedTo?.lastName}</span>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        a.status === "accepted" ? "bg-[#e0f8ed] text-[#00c875]" :
                        a.status === "rejected" ? "bg-[#fde8ec] text-[#df2f4a]" :
                        "bg-[#fff3e0] text-[#fdab3d]"
                      }`}>
                        {a.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Tasks */}
            <div className="rounded-xl bg-white border border-[#e6e9ef] p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-[#323338]">Tasks</h3>
                <button
                  onClick={() => setQuickAction(quickAction === "task" ? null : "task")}
                  className="text-[#6161ff] hover:text-[#5050e6]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              {quickAction === "task" && (
                <div className="mb-3 p-3 rounded-lg bg-[#f6f7fb] animate-fadeIn space-y-2">
                  <input
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="Task title"
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm bg-white"
                  />
                  <input
                    type="date"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm bg-white"
                  />
                  <button onClick={handleCreateTask} className="w-full px-3 py-2 rounded-lg bg-[#6161ff] text-white text-sm font-medium hover:bg-[#5050e6]">
                    Create Task
                  </button>
                </div>
              )}

              <div className="space-y-2">
                {lead.tasks?.length === 0 && <p className="text-xs text-[#a1a1b5]">No tasks yet</p>}
                {lead.tasks?.map((task: any) => (
                  <div key={task.id} className="flex items-center gap-3 py-2 border-b border-[#f6f7fb] last:border-0">
                    <button
                      onClick={() => handleToggleTask(task.id, task.status)}
                      className={`h-5 w-5 rounded border-2 flex items-center justify-center transition-colors shrink-0 ${
                        task.status === "completed"
                          ? "bg-[#00c875] border-[#00c875] text-white"
                          : "border-[#e6e9ef] hover:border-[#6161ff]"
                      }`}
                    >
                      {task.status === "completed" && <Check className="h-3 w-3" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm ${task.status === "completed" ? "line-through text-[#a1a1b5]" : "text-[#323338]"}`}>
                        {task.title}
                      </p>
                      {task.dueDate && (
                        <p className={`text-xs ${new Date(task.dueDate) < new Date() && task.status === "pending" ? "text-[#df2f4a]" : "text-[#a1a1b5]"}`}>
                          Due {formatDate(task.dueDate)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Timeline + Quotations */}
          <div className="lg:col-span-2 space-y-6">
            {/* Quick Actions */}
            <div className="flex gap-2">
              <button onClick={() => setQuickAction(quickAction === "note" ? null : "note")} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#e6e9ef] text-sm text-[#676879] hover:border-[#6161ff] hover:text-[#6161ff] transition-colors">
                <MessageSquare className="h-4 w-4" /> Add Note
              </button>
              <button onClick={() => setQuickAction(quickAction === "call" ? null : "call")} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#e6e9ef] text-sm text-[#676879] hover:border-[#fdab3d] hover:text-[#fdab3d] transition-colors">
                <PhoneCall className="h-4 w-4" /> Log Call
              </button>
              <label className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#e6e9ef] text-sm text-[#676879] hover:border-[#e2445c] hover:text-[#e2445c] transition-colors cursor-pointer">
                <Upload className="h-4 w-4" /> Upload Quotation
                <input type="file" accept=".pdf,image/*" className="hidden" onChange={handleUploadQuotation} />
              </label>
            </div>

            {/* Quick Action Forms */}
            {quickAction === "note" && (
              <div className="rounded-xl bg-white border border-[#e6e9ef] p-4 animate-fadeIn">
                <textarea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Write a note..."
                  rows={3}
                  className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm resize-none"
                />
                <div className="flex justify-end gap-2 mt-2">
                  <button onClick={() => { setQuickAction(null); setNoteText(""); }} className="px-3 py-1.5 text-sm text-[#676879]">Cancel</button>
                  <button onClick={handleAddNote} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#6161ff] text-white text-sm font-medium hover:bg-[#5050e6]">
                    <Send className="h-3.5 w-3.5" /> Save Note
                  </button>
                </div>
              </div>
            )}

            {quickAction === "call" && (
              <div className="rounded-xl bg-white border border-[#e6e9ef] p-4 animate-fadeIn">
                <textarea
                  value={callNote}
                  onChange={(e) => setCallNote(e.target.value)}
                  placeholder="Call summary..."
                  rows={3}
                  className="w-full rounded-lg border border-[#e6e9ef] px-3 py-2 text-sm resize-none"
                />
                <div className="flex justify-end gap-2 mt-2">
                  <button onClick={() => { setQuickAction(null); setCallNote(""); }} className="px-3 py-1.5 text-sm text-[#676879]">Cancel</button>
                  <button onClick={handleLogCall} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#fdab3d] text-white text-sm font-medium hover:bg-[#e89a2d]">
                    <PhoneCall className="h-3.5 w-3.5" /> Log Call
                  </button>
                </div>
              </div>
            )}

            {/* Tabs */}
            <div className="flex gap-1 border-b border-[#e6e9ef]">
              {["timeline", "quotations", "notes"].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2.5 text-sm font-medium capitalize transition-colors relative ${
                    activeTab === tab ? "text-[#6161ff]" : "text-[#676879] hover:text-[#323338]"
                  }`}
                >
                  {tab}
                  {activeTab === tab && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#6161ff] rounded-full" />
                  )}
                </button>
              ))}
            </div>

            {/* Timeline */}
            {activeTab === "timeline" && (
              <div className="space-y-0">
                {lead.activities?.length === 0 && (
                  <p className="text-sm text-[#a1a1b5] text-center py-8">No activity yet</p>
                )}
                {lead.activities?.map((activity: any, i: number) => {
                  const color = getActivityColor(activity.type);
                  const showDate = i === 0 || formatDate(activity.createdAt) !== formatDate(lead.activities[i - 1].createdAt);
                  return (
                    <div key={activity.id}>
                      {showDate && (
                        <div className="flex items-center gap-3 py-3">
                          <div className="h-px flex-1 bg-[#e6e9ef]" />
                          <span className="text-xs font-medium text-[#a1a1b5]">{formatDate(activity.createdAt)}</span>
                          <div className="h-px flex-1 bg-[#e6e9ef]" />
                        </div>
                      )}
                      <div className="flex gap-3 pb-4 animate-fadeIn" style={{ animationDelay: `${i * 30}ms` }}>
                        <div className="flex flex-col items-center">
                          <div
                            className="h-8 w-8 rounded-full flex items-center justify-center text-white shrink-0"
                            style={{ background: color }}
                          >
                            {getActivityIcon(activity.type)}
                          </div>
                          {i < lead.activities.length - 1 && (
                            <div className="w-px flex-1 bg-[#e6e9ef] mt-1" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0 pt-1">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-[#323338]">{activity.title}</p>
                            <span className="text-xs text-[#a1a1b5]">
                              {new Date(activity.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </span>
                          </div>
                          {activity.description && (
                            <p className="text-sm text-[#676879] mt-0.5">{activity.description}</p>
                          )}
                          {activity.user && (
                            <p className="text-xs text-[#a1a1b5] mt-1">by {activity.user.firstName} {activity.user.lastName}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quotations */}
            {activeTab === "quotations" && (
              <div className="space-y-3">
                {lead.quotations?.length === 0 && (
                  <div className="text-center py-12 text-[#a1a1b5]">
                    <FileText className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    <p className="text-sm">No quotations uploaded</p>
                  </div>
                )}
                {lead.quotations?.map((q: any) => (
                  <div key={q.id} className="rounded-xl bg-white border border-[#e6e9ef] p-4 flex items-center justify-between animate-fadeIn">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-[#fce4ec] flex items-center justify-center">
                        <FileText className="h-5 w-5 text-[#e2445c]" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[#323338]">{q.fileName}</p>
                        <p className="text-xs text-[#a1a1b5]">
                          Uploaded by {q.uploadedBy?.firstName} • {formatDate(q.createdAt)}
                        </p>
                        {q.notes && <p className="text-xs text-[#676879] mt-0.5">{q.notes}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setPdfPreviewUrl(`http://localhost:4000${q.fileUrl}`);
                          setPdfPreviewName(q.fileName);
                        }}
                        className="p-2 rounded-lg text-[#00c875] hover:bg-[#e0f8ed] transition-colors"
                        title="View PDF"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <a
                        href={`http://localhost:4000${q.fileUrl}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-lg text-[#6161ff] hover:bg-[#e8e8ff] transition-colors"
                        title="Download"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Notes */}
            {activeTab === "notes" && (
              <div className="space-y-3">
                {lead.notes?.length === 0 && (
                  <p className="text-sm text-[#a1a1b5] text-center py-8">No notes yet</p>
                )}
                {lead.notes?.map((note: any) => (
                  <div key={note.id} className="rounded-xl bg-white border border-[#e6e9ef] p-4 animate-fadeIn">
                    <div className="flex items-start gap-3">
                      <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#579bfc] to-[#6161ff] flex items-center justify-center text-white text-xs font-bold shrink-0">
                        {note.createdBy?.firstName?.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-[#323338]">
                            {note.createdBy?.firstName} {note.createdBy?.lastName}
                          </p>
                          <p className="text-xs text-[#a1a1b5]">{formatDateTime(note.createdAt)}</p>
                        </div>
                        <p className="text-sm text-[#676879] mt-1">{note.content}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        )}
      </div>

      {/* PDF Preview Modal */}
      {pdfPreviewUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden transform transition-all">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e6e9ef] bg-white z-10">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-[#fce4ec] flex items-center justify-center">
                  <FileText className="h-5 w-5 text-[#e2445c]" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#323338] truncate max-w-md">{pdfPreviewName}</h3>
                  <p className="text-sm text-[#a1a1b5]">Quotation Preview</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href={pdfPreviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#6161ff] text-white text-sm font-medium hover:bg-[#5050e6] transition-transform shadow-md hover:-translate-y-0.5"
                >
                  <Download className="h-4 w-4" /> Download File
                </a>
                <div className="w-px h-6 bg-[#e6e9ef] mx-1"></div>
                <button
                  onClick={() => setPdfPreviewUrl(null)}
                  className="p-2 rounded-lg text-[#676879] hover:bg-[#f6f7fb] hover:text-[#df2f4a] transition-colors"
                  title="Close Preview"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-[#d4d4d8] relative flex items-center justify-center">
              {/* Full height iframe */}
              <iframe
                src={`${pdfPreviewUrl}#view=FitH`}
                className="w-full h-full border-0 absolute inset-0 bg-transparent"
                title="PDF Preview"
              />
            </div>
          </div>
        </div>
      )}

      <LostReasonModal
        leadId={lostModalLeadId}
        isOpen={!!lostModalLeadId}
        onClose={() => setLostModalLeadId("")}
        onSuccess={handleLostSuccess}
      />

      <EditLeadModal
        lead={editingLead}
        isOpen={!!editingLead}
        onClose={() => setEditingLead(null)}
        onSuccess={() => {
          setEditingLead(null);
          fetchLead();
        }}
      />
    </DashboardLayout>
  );
}

function InfoRow({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color?: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="text-[#a1a1b5]">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-[#a1a1b5]">{label}</p>
        <p className="text-sm font-medium truncate" style={{ color: color || "#323338" }}>{value}</p>
      </div>
    </div>
  );
}
