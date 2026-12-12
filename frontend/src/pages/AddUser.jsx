
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";

function AddUser() {
    const navigate = useNavigate();

    const [roles, setRoles] = useState([]);
    const [form, setForm] = useState({
        FullName: "",
        Email: "",
        Password: "",
        RoleID: ""
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        api.get("/users/roles")
            .then(response => setRoles(response.data))
            .catch(() => setError("Unable to load roles."));
    }, []);

    const handleChange = e => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async e => {
        e.preventDefault();
        setError("");

        if (!form.FullName.trim() || !form.Email.trim() ||
            !form.Password || !form.RoleID) {
            setError("Please complete all required fields.");
            return;
        }

        if (form.Password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        try {
            setLoading(true);

            await api.post("/users", {
                ...form,
                FullName: form.FullName.trim(),
                Email: form.Email.trim()
            });

            alert("User created successfully!");
            navigate("/users");

        } catch (err) {
            setError(err.response?.data?.message || "Failed to create user.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container-fluid">
            <div className="mb-4">
                <h2 className="fw-bold">Add New User</h2>
                <p className="text-muted">Create a new DentaFlow account.</p>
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
                                <label className="form-label">Password *</label>
                                <input
                                    type="password"
                                    name="Password"
                                    className="form-control"
                                    value={form.Password}
                                    onChange={handleChange}
                                    minLength="8"
                                    required
                                />
                                <small className="text-muted">
                                    Minimum 8 characters.
                                </small>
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
                        </div>

                        <div className="d-flex gap-2 mt-4">
                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={loading}
                            >
                                {loading ? "Creating..." : "Create User"}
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

export default AddUser;
