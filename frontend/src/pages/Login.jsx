import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { getToken, saveSession } from "../utils/auth";

export default function Login() {
    const navigate = useNavigate();
    const [form, setForm] = useState({ Email: "", Password: "" });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    if (getToken()) return <Navigate to="/" replace />;

    const handleChange = (e) =>
        setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const res = await api.post("/auth/login", form);
            saveSession(res.data.token, res.data.user);
            navigate("/", { replace: true });
        } catch (err) {
            const d = err.response?.data;
            setError(d ? `${d.message}${d.detail ? " (" + d.detail + ")" : ""}` : "Unable to reach the server.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-card">
                <div className="text-center mb-4">
                    <div className="login-icon">
                        <i className="bi bi-heart-pulse"></i>
                    </div>
                    <h3 className="fw-bold mb-0">DentaFlow</h3>
                    <p className="text-muted">Smile With Dr. Asha Dental Clinic</p>
                </div>

                {error && <div className="alert alert-danger py-2">{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                        <label className="form-label">Email</label>
                        <input type="email" className="form-control" name="Email"
                            value={form.Email} onChange={handleChange}
                            autoComplete="username" required autoFocus />
                    </div>

                    <div className="mb-4">
                        <label className="form-label">Password</label>
                        <input type="password" className="form-control" name="Password"
                            value={form.Password} onChange={handleChange}
                            autoComplete="current-password" required />
                    </div>

                    <button className="btn btn-primary w-100" type="submit" disabled={loading}>
                        {loading ? "Signing in..." : "Sign In"}
                    </button>
                </form>
            </div>
        </div>
    );
}
