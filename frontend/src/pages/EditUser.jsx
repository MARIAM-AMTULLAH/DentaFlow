
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

function EditUser() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [roles, setRoles] = useState([]);
    const [form, setForm] = useState({
        FullName: "",
        Email: "",
        RoleID: "",
        Password: ""
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadData = async () => {
            try {
                const [userResponse, rolesResponse] = await Promise.all([
                    api.get(`/users/${id}`),
                    api.get("/users/roles")
                ]);

                const user = userResponse.data;

                setForm({
                    FullName: user.FullName,
                    Email: user.Email,
                    RoleID: String(user.RoleID),
                    Password: ""
                });

                setRoles(rolesResponse.data);

            } catch (err) {
                setError(err.response?.data?.message || "Failed to load user.");
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [id]);

    const handleChange = e => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async e => {
        e.preventDefault();
        setError("");

        if (form.Password && form.Password.length < 8) {
            setError("New password must contain at least 8 characters.");
            return;
        }

        try {
            setSaving(true);

            await api.put(`/users/${id}`, {
                ...form,
                FullName: form.FullName.trim(),
                Email: form.Email.trim()
            });

            alert("User updated successfully!");
            navigate("/users");

        } catch (err) {
            setError(err.response?.data?.message || "Failed to update user.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <p>Loading user details...</p>;

    return (
        <div className="container-fluid">
            <div className="mb-4">
                <h2 className="fw-bold">Edit User</h2>
                <p className="text-muted">Update account information and role.</p>
            </div>

            <div className="card border-0 shadow-sm">
                <div className="card-body p-4">
                    {error && <div className="alert alert-danger">{error}</div>}

                    <form onSubmit={handleSubmit}>
                        <div className="row g-3">
                            <div className="col-md-6">
                                <label className="form-label">Full Name *</label>
                                <input
                                    type="text"
                                    name="FullName"
                                    className="form-control"
                                    value={form.FullName}
                                    onChange={handleChange}
                                    maxLength="100"
                                    required
                                />
                            </div>

                            <div className="col-md-6">
                                <label className="form-label">Email Address *</label>
                                <input
                                    type="email"
                                    name="Email"
                                    className="form-control"
                                    value={form.Email}
                                    onChange={handleChange}
                                    maxLength="150"
                                    required
                                />
                            </div>

                            <div className="col-md-6">
                                <label className="form-label">System Role *</label>
                                <select
                                    name="RoleID"
                                    className="form-select"
                                    value={form.RoleID}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">Select Role</option>
                                    {roles.map(role => (
                                        <option key={role.RoleID} value={role.RoleID}>
                                            {role.RoleName}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="col-md-6">
                                <label className="form-label">New Password</label>
                                <input
                                    type="password"
                                    name="Password"
                                    className="form-control"
                                    value={form.Password}
                                    onChange={handleChange}
                                    minLength="8"
                                    placeholder="Leave blank to keep current password"
                                />
                            </div>
                        </div>

                        <div className="d-flex gap-2 mt-4">
                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={saving}
                            >
                                {saving ? "Saving..." : "Save Changes"}
                            </button>

                            <Link to="/users" className="btn btn-light border">
                                Cancel
                            </Link>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default EditUser;
