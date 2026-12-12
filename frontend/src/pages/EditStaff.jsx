import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

export default function EditStaff() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [form, setForm] = useState({
        UserID: "",
        FullName: "",
        JobTitle: "",
        Phone: "",
        JoiningDate: ""
    });
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const load = async () => {
            try {
                const [staffRes, usersRes] = await Promise.all([
                    api.get(`/staff/${id}`),
                    api.get("/users")
                ]);

                const s = staffRes.data;
                setUsers(usersRes.data);
                setForm({
                    UserID: s.UserID ? String(s.UserID) : "",
                    FullName: s.FullName || "",
                    JobTitle: s.JobTitle || "",
                    Phone: s.Phone || "",
                    JoiningDate: s.JoiningDate ? s.JoiningDate.slice(0, 10) : ""
                });
            } catch (err) {
                setError(err.response?.data?.message || "Unable to load staff member.");
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [id]);

    const handleChange = (e) =>
        setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        try {
            setSaving(true);
            await api.put(`/staff/${id}`, {
                ...form,
                UserID: form.UserID ? Number(form.UserID) : null
            });
            alert("Staff member updated successfully!");
            navigate(`/staff/view/${id}`);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to update staff member.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="container py-5 text-center">Loading staff member...</div>;
    }

    return (
        <div className="container-fluid p-4">
            <h2 className="mb-4">Edit Staff Member</h2>

            {error && <div className="alert alert-danger">{error}</div>}

            <div className="card p-4 shadow-sm">
                <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                        <label className="form-label">Linked User Account (optional)</label>
                        <select className="form-select" name="UserID"
                            value={form.UserID} onChange={handleChange}>
                            <option value="">No linked account</option>
                            {users.map(u => (
                                <option key={u.UserID} value={u.UserID}>
                                    {u.FullName} ({u.Email})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Full Name *</label>
                        <input className="form-control" name="FullName"
                            value={form.FullName} onChange={handleChange} required />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Job Title *</label>
                        <input className="form-control" name="JobTitle"
                            value={form.JobTitle} onChange={handleChange} required />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Phone</label>
                        <input className="form-control" name="Phone"
                            value={form.Phone} onChange={handleChange} />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Joining Date</label>
                        <input type="date" className="form-control" name="JoiningDate"
                            value={form.JoiningDate} onChange={handleChange} />
                    </div>

                    <button className="btn btn-primary me-2" type="submit" disabled={saving}>
                        {saving ? "Saving..." : "Update Staff"}
                    </button>
                    <button className="btn btn-secondary" type="button"
                        onClick={() => navigate("/staff")}>
                        Cancel
                    </button>
                </form>
            </div>
        </div>
    );
}
