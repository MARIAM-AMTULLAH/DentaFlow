import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

export default function AddStaff() {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        UserID: "",
        FullName: "",
        JobTitle: "",
        Phone: "",
        JoiningDate: ""
    });

    const [error, setError] = useState("");
    const [users, setUsers] = useState([]);

    useEffect(() => {
        api.get("/users").then(res => setUsers(res.data)).catch(() => {});
    }, []);

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            await api.post("/staff", form);
            alert("Staff member added successfully!");
            navigate("/staff");
        } catch (err) {
            setError(err.response?.data?.message || "Unable to add staff.");
        }
    };

    return (
        <div className="container-fluid p-4">
            <h2 className="mb-4">Add Staff Member</h2>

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
                            value={form.JobTitle} onChange={handleChange}
                            placeholder="Dentist, Receptionist, Assistant..." required />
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

                    <button className="btn btn-primary me-2" type="submit">
                        Save Staff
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