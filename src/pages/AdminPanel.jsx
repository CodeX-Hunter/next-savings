import React, { useState, useEffect } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { format } from "date-fns";
import {
  Copy,
  X,
  Check,
  UserPlus,
  CreditCard,
  Search,
  Users,
  PlusCircle,
  Download,
  Trash2,
  Edit,
  History,
  Archive,
} from "lucide-react";

const API_URL = `${import.meta.env.VITE_API_URL}/api`;

const AdminPanel = () => {
  const [members, setMembers] = useState([]);
  const [deletedMembers, setDeletedMembers] = useState([]);
  const [viewMode, setViewMode] = useState("active");
  const [searchTerm, setSearchTerm] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [showAddMemberForm, setShowAddMemberForm] = useState(false);

  // MODAL STATES
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showEditTrxModal, setShowEditTrxModal] = useState(false);

  // DATA STATES
  const [memberHistory, setMemberHistory] = useState([]);
  const [selectedTrx, setSelectedTrx] = useState(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [editTrxData, setEditTrxData] = useState({
    amount: 0,
    method: "",
    date: "",
    reason: "",
  });

  const getCurrentDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  const [newMember, setNewMember] = useState({
    name: "",
    phone: "",
    joinedDate: new Date().toISOString().split("T")[0],
  });

  const [payment, setPayment] = useState({
    amount: 500,
    method: "Cash",
    date: getCurrentDateTime(),
  });

  // --- FETCHING ---
  const fetchMembers = async () => {
    try {
      const res = await axios.get(`${API_URL}/dashboard`);
      setMembers(res.data.members);
    } catch (error) {
      toast.error("Failed to load members");
    }
  };

  const fetchDeleted = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`${API_URL}/deleted-members`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setDeletedMembers(res.data);
    } catch (err) {
      toast.error("Failed to load archives");
    }
  };

  const fetchHistory = async (id) => {
    const res = await axios.get(`${API_URL}/history/${id}`);
    setMemberHistory(res.data);
  };

  useEffect(() => {
    fetchMembers();
  }, []);
  useEffect(() => {
    if (viewMode === "deleted") fetchDeleted();
  }, [viewMode]);

  const getAuthConfig = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  });

  // --- CSV EXPORT FUNCTION (NEW) ---
  const handleExport = async () => {
    const loading = toast.loading("Generating CSV Report...");
    try {
      // 1. Fetch Data
      const res = await axios.get(`${API_URL}/export`, getAuthConfig());
      const data = res.data;

      if (!data || data.length === 0) {
        toast.error("No transactions found to export", { id: loading });
        return;
      }

      // 2. Convert to CSV
      // Get headers from the first object
      const headers = Object.keys(data[0]);
      // Map rows
      const csvRows = [
        headers.join(","), // Header Row
        ...data.map((row) =>
          headers
            .map((fieldName) => {
              const val = row[fieldName] ? String(row[fieldName]) : "";
              // Handle commas inside data by wrapping in quotes
              return `"${val.replace(/"/g, '""')}"`;
            })
            .join(",")
        ),
      ].join("\n");

      // 3. Trigger Download
      const blob = new Blob([csvRows], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.setAttribute("hidden", "");
      a.setAttribute("href", url);
      a.setAttribute(
        "download",
        `Transaction_History_${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      toast.success("Download started!", { id: loading });
    } catch (err) {
      console.error(err);
      toast.error("Export failed. Check console.", { id: loading });
    }
  };

  // --- HANDLERS ---
  const handleAddMember = async (e) => {
    e.preventDefault();
    setIsAddingMember(true);
    const loading = toast.loading("Adding new member...");
    try {
      await axios.post(`${API_URL}/members`, newMember, getAuthConfig());
      toast.success("Member added successfully!", { id: loading });
      setNewMember({
        name: "",
        phone: "",
        joinedDate: new Date().toISOString().split("T")[0],
      });
      setShowAddMemberForm(false);
      fetchMembers();
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to add member", {
        id: loading,
      });
    } finally {
      setIsAddingMember(false);
    }
  };

  const handleUpdateMember = async () => {
    try {
      await axios.put(
        `${API_URL}/members/${selectedMember._id}`,
        selectedMember,
        getAuthConfig()
      );
      toast.success("Member updated");
      setShowEditModal(false);
      fetchMembers();
    } catch (err) {
      toast.error("Update failed");
    }
  };

  const handleDeleteMember = async () => {
    if (!deleteReason) return toast.error("Reason is required!");
    const loading = toast.loading("Archiving member...");
    try {
      await axios.delete(`${API_URL}/members/${selectedMember._id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        data: { reason: deleteReason },
      });
      toast.success("Member archived successfully", { id: loading });
      setShowDeleteModal(false);
      setDeleteReason("");
      fetchMembers();
    } catch (err) {
      toast.error("Delete failed. Check console.", { id: loading });
    }
  };

  const handlePayment = async () => {
    if (!selectedMember) return;
    const loading = toast.loading("Processing payment...");
    try {
      await axios.post(
        `${API_URL}/transaction`,
        { ...payment, memberId: selectedMember._id },
        getAuthConfig()
      );

      const res = await axios.get(`${API_URL}/dashboard`);
      const freshStats = res.data.stats;
      const newTotal = selectedMember.totalPaid + Number(payment.amount);
      const diff = freshStats.targetPerPerson - newTotal;
      let statusMsg =
        diff > 0
          ? `⚠️ Due Remaining: ${diff} BDT`
          : diff === 0
          ? `🎉 Status: Fully Clear`
          : `🎉 Status: Fully Clear + Advance: ${Math.abs(diff)} BDT`;

      const globalTotal = freshStats.totalCollected.toLocaleString("en-BD");
      const receiptText = `✅ **PAYMENT RECEIVED**\n\n👤 Member: ${
        selectedMember.name
      }\n💰 Amount: ${payment.amount} BDT\n📱 Method: ${
        payment.method
      }\n📅 Date: ${format(
        new Date(payment.date),
        "dd MMM yyyy • h:mm a"
      )}\n\n${statusMsg}\n\n🏦 Total Fund: ${globalTotal} BDT`;

      setReceipt(receiptText);
      toast.success("Payment recorded!", { id: loading });
      setShowModal(false);
      setPayment((prev) => ({ ...prev, date: getCurrentDateTime() }));
      fetchMembers();
    } catch (err) {
      toast.error("Payment failed", { id: loading });
    }
  };

  const handleUpdateTrx = async () => {
    if (!editTrxData.reason) return toast.error("Audit reason required");
    try {
      await axios.put(
        `${API_URL}/transaction/${selectedTrx._id}`,
        editTrxData,
        getAuthConfig()
      );
      toast.success("Transaction updated");
      setShowEditTrxModal(false);
      fetchHistory(selectedMember._id);
      fetchMembers();
    } catch (err) {
      toast.error("Failed to update");
    }
  };

  const filteredMembers = members.filter(
    (m) =>
      m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.phone.includes(searchTerm)
  );
  const paymentMethods = [
    {
      id: "Cash",
      label: "Cash",
      color: "bg-green-100 text-green-700 border-green-200",
    },
    {
      id: "Bkash",
      label: "Bkash",
      color: "bg-pink-100 text-pink-700 border-pink-200",
    },
    {
      id: "Nagad",
      label: "Nagad",
      color: "bg-orange-100 text-orange-700 border-orange-200",
    },
    {
      id: "Rocket",
      label: "Rocket",
      color: "bg-blue-100 text-blue-700 border-blue-200",
    },
    {
      id: "Bank",
      label: "Bank",
      color: "bg-purple-100 text-purple-700 border-purple-200",
    },
  ];

  return (
    <div className="space-y-8 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            Admin Control Panel
          </h1>
          <p className="text-gray-500 mt-1">
            Manage members and track payments
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* View Toggle */}
          <div className="bg-white border border-gray-200 p-1 rounded-xl flex">
            <button
              onClick={() => setViewMode("active")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                viewMode === "active"
                  ? "bg-indigo-100 text-indigo-700"
                  : "text-gray-500"
              }`}
            >
              Active
            </button>
            <button
              onClick={() => setViewMode("deleted")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                viewMode === "deleted"
                  ? "bg-red-100 text-red-700"
                  : "text-gray-500"
              }`}
            >
              Archived
            </button>
          </div>

          {/* EXPORT BUTTON - NOW ACTIVE */}
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 bg-white text-gray-700 px-4 py-2.5 rounded-xl border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 transition-all font-medium hidden sm:flex"
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {/* --- VIEW: ACTIVE MEMBERS --- */}
      {viewMode === "active" && (
        <>
          {!showAddMemberForm && (
            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl shadow-sm border border-indigo-100 p-6">
              <div className="flex flex-col sm:flex-row gap-4 justify-between">
                <div className="flex  items-center gap-3">
                  <div className="p-2 bg-white rounded-lg shadow-sm">
                    <UserPlus size={20} className="text-indigo-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-sm lg:text-lg">
                      Add New Member
                    </h3>
                    <p className="text-gray-500 text-sm">
                      Click to register a new member
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowAddMemberForm(true)}
                  className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold px-4 py-2 rounded-xl shadow-lg shadow-indigo-200 hover:shadow-xl transition-all duration-300 flex items-center gap-2"
                >
                  <PlusCircle size={18} /> Add Member
                </button>
              </div>
            </div>
          )}

          {showAddMemberForm && (
            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl shadow-sm border border-indigo-100 p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white rounded-lg shadow-sm">
                    <UserPlus size={20} className="text-indigo-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-md lg:text-lg">
                      Add New Member
                    </h3>
                    <p className="text-gray-500 text-sm">
                      Register new members to the system
                    </p>
                  </div>
                </div>
                <div>
                  <button
                    onClick={() => setShowAddMemberForm(false)}
                    className="p-2 hover:bg-white/50 rounded-full transition"
                  >
                    <X size={20} className="text-gray-500" />
                  </button>
                </div>
              </div>

              <form
                onSubmit={handleAddMember}
                className="grid grid-cols-1 md:grid-cols-4 gap-4"
              >
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name
                  </label>
                  <input
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                    placeholder="John Doe"
                    value={newMember.name}
                    onChange={(e) =>
                      setNewMember({ ...newMember, name: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number
                  </label>
                  <input
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                    placeholder="+8801XXXXXXXXX"
                    value={newMember.phone}
                    onChange={(e) =>
                      setNewMember({ ...newMember, phone: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Join Date
                  </label>
                  <input
                    type="date"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                    value={newMember.joinedDate}
                    onChange={(e) =>
                      setNewMember({ ...newMember, joinedDate: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="flex justify-between gap-3 items-center items-end">
                  <button
                    type="button"
                    onClick={() => setShowAddMemberForm(false)}
                    className="w-full bg-white text-gray-700 border border-gray-300 hover:border-gray-400 font-semibold py-3.5 px-4 rounded-xl shadow-sm hover:shadow transition-all duration-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isAddingMember}
                    className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold py-3.5 px-4 rounded-xl shadow-lg shadow-indigo-200 hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isAddingMember ? (
                      <div className=" animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    ) : (
                      <>
                        <PlusCircle size={18} /> Add
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-100 rounded-lg">
                    <Users size={20} className="text-indigo-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">
                      All Members
                    </h3>
                    <p className="text-gray-500 text-sm">
                      {members.length} total members
                    </p>
                  </div>
                </div>
                <div className="relative w-full md:w-auto">
                  <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400">
                    <Search size={18} />
                  </div>
                  <input
                    type="text"
                    placeholder="Search by name or phone..."
                    className="w-full md:w-64 pl-12 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="p-4 pl-6 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Member
                    </th>
                    <th className="p-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden lg:table-cell">
                      Phone
                    </th>
                    <th className="p-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Total Paid
                    </th>
                    <th className="p-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider pr-6">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredMembers.map((m) => (
                    <tr
                      key={m._id}
                      className="hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="p-4 pl-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-xl flex items-center justify-center">
                            <span className="font-bold text-indigo-700">
                              {m.name.charAt(0)}
                            </span>
                          </div>
                          <div>
                            <p className="font-semibold text-gray-800">
                              {m.name}
                            </p>
                            <p className="text-xs text-gray-400 lg:hidden">
                              {m.phone}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 hidden lg:table-cell">
                        <p className="text-gray-600 font-mono">{m.phone}</p>
                      </td>
                      <td className="p-4">
                        <div className="font-mono font-bold text-gray-800">
                          {m.totalPaid} BDT
                        </div>
                      </td>
                      <td className="p-4 pr-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              setSelectedMember(m);
                              fetchHistory(m._id);
                              setShowHistoryModal(true);
                            }}
                            className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                            title="History"
                          >
                            <History size={16} />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedMember(m);
                              setShowEditModal(true);
                            }}
                            className="p-2 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition"
                            title="Edit"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedMember(m);
                              setShowDeleteModal(true);
                            }}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>

                          <button
                            onClick={() => {
                              setSelectedMember(m);
                              setPayment({
                                ...payment,
                                date: getCurrentDateTime(),
                              });
                              setShowModal(true);
                            }}
                            className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-xl font-semibold shadow-md shadow-emerald-100 hover:shadow-lg transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 flex items-center px-3 py-1.5 text-xs gap-1.5 rounded-lg sm:px-5 sm:py-2.5 sm:text-sm sm:gap-2 sm:rounded-xl"
                          >
                            <CreditCard className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            <span className="hidden sm:inline">
                              Add Payment
                            </span>
                            <span className="sm:hidden">Pay</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* --- VIEW: DELETED ARCHIVES --- */}
      {viewMode === "deleted" && (
        <div className="space-y-4 animate-in fade-in">
          {deletedMembers.map((archive) => (
            <div
              key={archive._id}
              className="bg-white p-5 rounded-2xl border border-red-50 shadow-sm flex flex-col md:flex-row justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="p-2 bg-red-50 rounded-lg">
                  <Archive size={20} className="text-red-500" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-800 text-lg">
                    {archive.name}
                  </h3>
                  <p className="text-sm text-gray-500">
                    Deleted:{" "}
                    <span className="font-mono">
                      {format(new Date(archive.deletedAt), "dd MMM yyyy")}
                    </span>
                  </p>
                  <div className="mt-2 bg-gray-50 p-2 rounded-lg text-xs text-gray-600 border border-gray-100">
                    Reason: {archive.deletionReason}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500 uppercase font-bold">
                  Paid Before Deletion
                </p>
                <p className="text-2xl font-bold text-red-600 font-mono mt-1">
                  {archive.totalPaidAtDeletion} BDT
                </p>
              </div>
            </div>
          ))}
          {deletedMembers.length === 0 && (
            <div className="text-center py-12 text-gray-400 bg-white rounded-2xl border border-gray-100">
              No archived members found.
            </div>
          )}
        </div>
      )}

      {/* --- MODALS --- */}
      {showModal && selectedMember && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-end md:items-center p-4 z-50">
          <div className="bg-white p-6 rounded-t-3xl md:rounded-3xl shadow-2xl w-full max-w-md animate-in slide-in-from-bottom-10">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-xl font-bold text-gray-800">New Payment</h3>
                <p className="text-sm text-gray-500">
                  for {selectedMember.name}
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition"
              >
                <X size={20} className="text-gray-500" />
              </button>
            </div>
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Amount (BDT)
                </label>
                <input
                  type="number"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-lg font-bold text-emerald-600 transition-all"
                  value={payment.amount}
                  onChange={(e) =>
                    setPayment({ ...payment, amount: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Payment Method
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {paymentMethods.map((method) => (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() =>
                        setPayment({ ...payment, method: method.id })
                      }
                      className={`py-3 rounded-xl font-semibold border transition-all ${
                        payment.method === method.id
                          ? `${method.color} ring-2 ring-offset-2 ring-opacity-50 border-transparent`
                          : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      {method.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date & Time
                </label>
                <input
                  type="datetime-local"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  value={payment.date}
                  onChange={(e) =>
                    setPayment({ ...payment, date: e.target.value })
                  }
                />
              </div>
            </div>
            <button
              onClick={handlePayment}
              className="w-full mt-8 py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold rounded-xl shadow-lg shadow-indigo-200 hover:shadow-xl transition-all duration-300"
            >
              Confirm Transaction
            </button>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-end md:items-center p-4 z-50">
          <div className="bg-white p-6 rounded-t-3xl md:rounded-3xl shadow-2xl w-full max-w-md animate-in slide-in-from-bottom-10">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-red-600">Delete Member</h3>
              <button
                onClick={() => setShowDeleteModal(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition"
              >
                <X size={20} className="text-gray-500" />
              </button>
            </div>
            <div className="bg-red-50 p-4 rounded-xl border border-red-100 text-sm text-red-700 mb-4">
              This action is permanent. The user will be moved to archives.
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason (Required)
              </label>
              <textarea
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 outline-none transition-all h-24"
                placeholder="Why is this member being deleted?"
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
              ></textarea>
            </div>
            <button
              onClick={handleDeleteMember}
              className="w-full mt-6 py-3.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl shadow-lg shadow-red-200 transition-all"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-end md:items-center p-4 z-50">
          <div className="bg-white p-6 rounded-t-3xl md:rounded-3xl shadow-2xl w-full max-w-md animate-in slide-in-from-bottom-10">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800">Edit Details</h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition"
              >
                <X size={20} className="text-gray-500" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Name
                </label>
                <input
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={selectedMember.name}
                  onChange={(e) =>
                    setSelectedMember({
                      ...selectedMember,
                      name: e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone
                </label>
                <input
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={selectedMember.phone}
                  onChange={(e) =>
                    setSelectedMember({
                      ...selectedMember,
                      phone: e.target.value,
                    })
                  }
                />
              </div>
            </div>
            <button
              onClick={handleUpdateMember}
              className="w-full mt-6 py-3.5 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl shadow-lg shadow-orange-200 transition-all"
            >
              Save Changes
            </button>
          </div>
        </div>
      )}

      {showHistoryModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[80vh] animate-in zoom-in-95">
            <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
              <h3 className="font-bold text-gray-800">
                History: {selectedMember?.name}
              </h3>
              <button onClick={() => setShowHistoryModal(false)}>
                <X size={20} className="text-gray-500" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 space-y-3">
              {memberHistory.map((trx) => (
                <div
                  key={trx._id}
                  className="flex justify-between items-center p-3 border border-gray-100 rounded-xl hover:bg-gray-50 transition"
                >
                  <div>
                    <p className="font-bold text-gray-800">{trx.amount} BDT</p>
                    <p className="text-xs text-gray-500">
                      {format(new Date(trx.date), "dd MMM yyyy")} • {trx.method}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedTrx(trx);
                      setEditTrxData({
                        amount: trx.amount,
                        method: trx.method,
                        date: trx.date,
                        reason: "",
                      });
                      setShowEditTrxModal(true);
                    }}
                    className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs font-bold text-gray-600"
                  >
                    Edit
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showEditTrxModal && (
        <div className="fixed inset-0 bg-black/70 z-[60] flex items-center justify-center p-4">
          <div className="bg-white p-6 rounded-2xl w-full max-w-sm animate-in zoom-in">
            <h3 className="font-bold text-lg mb-4">Modify Transaction</h3>
            <div className="space-y-3">
              <input
                type="number"
                className="w-full px-4 py-2 border rounded-xl"
                value={editTrxData.amount}
                onChange={(e) =>
                  setEditTrxData({ ...editTrxData, amount: e.target.value })
                }
              />
              <input
                type="datetime-local"
                className="w-full px-4 py-2 border rounded-xl"
                value={editTrxData.date}
                onChange={(e) =>
                  setEditTrxData({ ...editTrxData, date: e.target.value })
                }
              />
              <textarea
                className="w-full px-4 py-2 border rounded-xl h-20"
                placeholder="Reason (Required)"
                value={editTrxData.reason}
                onChange={(e) =>
                  setEditTrxData({ ...editTrxData, reason: e.target.value })
                }
              ></textarea>
              <button
                onClick={handleUpdateTrx}
                className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold"
              >
                Update & Log
              </button>
              <button
                onClick={() => setShowEditTrxModal(false)}
                className="w-full py-3 bg-gray-100 text-gray-600 rounded-xl font-bold"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {receipt && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center p-4 z-50">
          <div className="bg-white p-6 rounded-2xl shadow-2xl w-full max-w-md animate-in zoom-in">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                <Check className="text-white" size={28} />
              </div>
              <h3 className="text-2xl font-bold text-gray-800">
                Payment Successful!
              </h3>
              <p className="text-gray-500 mt-1">Transaction completed</p>
            </div>
            <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-5 rounded-xl border border-gray-200 font-mono text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
              {receipt}
            </div>
            <div className="grid grid-cols-2 gap-3 mt-6">
              <button
                onClick={() => setReceipt(null)}
                className="py-3 rounded-xl font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-all"
              >
                Close
              </button>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(receipt);
                  toast.success("Receipt copied to clipboard!");
                }}
                className="py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 transition-all flex items-center justify-center gap-2"
              >
                <Copy size={18} /> Copy Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
