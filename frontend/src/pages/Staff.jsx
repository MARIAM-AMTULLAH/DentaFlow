import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

export default function Staff() {
    const [staff, setStaff] = useState([]);
    const [error, setError] = useState("");

    const loadStaff = async () => {
        try {
            const response = await api.get("/staff");
            setStaff(response.data);
            setError("");
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load staff.");
        }
    };

    useEffect(() => {
        loadStaff();
    }, []);

    const changeStatus = async (id, currentStatus) => {
        try {
            await api.patch(`/staff/${id}/status`, {
                IsActive: !currentStatus
            });
            loadStaff();
        } catch (err) {
            alert(err.response?.data?.message || "Could not update status.");
        }
    };

    return (
        <div className="container-fluid p-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2>Staff Management</h2>
                    <p className="text-muted">Manage dental clinic staff members.</p>
                </div>
                <Link to="/staff/add" className="btn btn-primary">
                    + Add Staff
                </Link>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <div className="card shadow-sm">
                <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="table-light">
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Job Title</th>
                                <th>Phone</th>
                                <th>Joining Date</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {staff.map(member => (
                                <tr key={member.StaffID}>
                                    <td>{member.StaffID}</td>
                                    <td>{member.FullName}</td>
                                    <td>{member.JobTitle}</td>
                                    <td>{member.Phone || "-"}</td>
                                    <td>
                                        {member.JoiningDate
                                            ? new Date(member.JoiningDate).toLocaleDateString()
                                            : "-"}
                                    </td>
                                    <td>
                                        <span className={`badge ${member.IsActive ? "bg-success" : "bg-secondary"}`}>
                                            {member.IsActive ? "Active" : "Inactive"}
                                        </span>
                                    </td>
                                    <td>
                                        <Link to={`/staff/view/${member.StaffID}`}
                                            className="btn btn-sm btn-outline-primary me-2">
                                            View
                                        </Link>
                                        <Link to={`/staff/edit/${member.StaffID}`}
                                            className="btn btn-sm btn-outline-secondary me-2">
                                            Edit
                                        </Link>
                                        <button
                                            className={`btn btn-sm ${member.IsActive ? "btn-outline-danger" : "btn-outline-success"}`}
                                            onClick={() => changeStatus(member.StaffID, member.IsActive)}
                                        >
                                            {member.IsActive ? "Deactivate" : "Activate"}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {staff.length === 0 && (
                                <tr>
                                    <td colSpan="7" className="text-center text-muted p-4">
                                        No staff records found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}