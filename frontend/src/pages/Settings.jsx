import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { getUser, clearSession } from "../utils/auth";

export default function Settings() {
    const navigate = useNavigate();
    const user = getUser();

    const [form, setForm] = useState({
        CurrentPassword: "",
        NewPassword: "",
        ConfirmPassword: ""
    });
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [saving, setSaving] = useState(false);

    const handleChange = (e) =>
        setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        if (form.NewPassword.length < 8) {
            setError("New password must contain at least 8 characters.");
            return;
        }
        if (form.NewPassword !== form.ConfirmPassword) {
            setError("New password and confirmation do not match.");
            return;
        }

        try {
            setSaving(true);
            await api.post("/auth/change-password", {
                CurrentPassword: form.CurrentPassword,
                NewPassword: form.NewPassword
            });
            setSuccess("Password changed successfully.");
            setForm({ CurrentPassword: "", NewPassword: "", ConfirmPassword: "" });
        } catch (err) {
            setError(err.response?.data?.message || "Unable to change password.");
        } finally {
            setSaving(false);
        }
    };

    const handleLogout = () => {
        clearSession();
        navigate("/login", { replace: true });
    };

    return (
        <div className="container-fluid p-4">
            <div className="mb-4">
                <h2>Settings</h2>
                <p className="text-muted mb-0">Manage your account and view system information.</p>
            </div>

            <div className="row g-4">
                <div className="col-lg-6">
                    <div className="card border-0 shadow-sm h-100">
                        <div className="card-body p-4">
                            <h5 className="fw-bold mb-3">My Profile</h5>

                            <div className="mb-3">
                                <small className="text-muted d-block">Full Name</small>
                                <strong>{user?.name}</strong>
                            </div>
                            <div className="mb-3">
                                <small className="text-muted d-block">Email</small>
                                <strong>{user?.email}</strong>
                            </div>
                            <div className="mb-4">
                                <small className="text-muted d-block">Role</small>
                                <span className="badge bg-success">{user?.role}</span>
                            </div>

                            <h6 className="fw-bold">System Information</h6>
                            <ul className="list-unstyled text-muted mb-4">
                                <li>Clinic: Smile With Dr. Asha Dental Clinic</li>
                                <li>System: DentaFlow Dental Clinic Management System</li>
                                <li>Currency: Pakistani Rupee (PKR)</li>
                            </ul>

                            <button className="btn btn-outline-danger" onClick={handleLogout}>
                                <i className="bi bi-box-arrow-right me-2"></i>
                                Logout
                            </button>
                        </div>
                    </div>
                </div>

                <div className="col-lg-6">
                    <div className="card border-0 shadow-sm h-100">
                        <div className="card-body p-4">
                            <h5 className="fw-bold mb-3">Change Password</h5>

                            {error && <div className="alert alert-danger">{error}</div>}
                            {success && <div className="alert alert-success">{success}</div>}

                            <form onSubmit={handleSubmit}>
                                <div className="mb-3">
                                    <label className="form-label">Current Password</label>
                                    <input type="password" className="form-control" name="CurrentPassword"
                                        value={form.CurrentPassword} onChange={handleChange}
                                        autoComplete="current-password" required />
                                </div>
                                <div className="mb-3">
                                    <label className="form-label">New Password</label>
                                    <input type="password" className="form-control" name="NewPassword"
                                        value={form.NewPassword} onChange={handleChange}
                                        autoComplete="new-password" required />
                                    <div className="form-text">Minimum 8 characters.</div>
                                </div>
                                <div className="mb-4">
                                    <label className="form-label">Confirm New Password</label>
                                    <input type="password" className="form-control" name="ConfirmPassword"
                                        value={form.ConfirmPassword} onChange={handleChange}
                                        autoComplete="new-password" required />
                                </div>

                                <button className="btn btn-primary" type="submit" disabled={saving}>
                                    {saving ? "Saving..." : "Update Password"}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
