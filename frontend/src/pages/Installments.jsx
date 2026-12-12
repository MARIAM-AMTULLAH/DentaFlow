
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

function Installments() {
    const navigate = useNavigate();

    const [schedules, setSchedules] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchSchedules();
        }, 300);

        return () => clearTimeout(timer);
    }, [search]);

    const fetchSchedules = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/installments", {
                params: { search }
            });

            setSchedules(response.data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load installment schedules."
            );
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (date) =>
        date ? new Date(date).toLocaleDateString() : "—";

    const formatAmount = (amount) =>
        Number(amount).toLocaleString("en-PK", {
            style: "currency",
            currency: "PKR"
        });

    return (
        <div className="installment-page">
            <div className="page-heading">
                <div>
                    <h2>Installment Management</h2>
                    <p>Manage scheduled payments for patient treatments.</p>
                </div>

                <button
                    className="btn btn-primary"
                    onClick={() => navigate("/installments/add")}
                >
                    <i className="bi bi-plus-lg me-2"></i>
                    Add Installment
                </button>
            </div>

            <div className="installment-filter-card">
                <label className="form-label">Search Patient</label>
                <input
                    type="text"
                    className="form-control"
                    placeholder="Search by patient name or code..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            <div className="installment-table-card">
                <div className="d-flex justify-content-between mb-3">
                    <h5>Installment Schedules</h5>
                    <span className="text-muted">
                        {schedules.length} records
                    </span>
                </div>

                {loading ? (
                    <div className="text-center py-5">
                        Loading schedules...
                    </div>
                ) : error ? (
                    <div className="alert alert-danger">{error}</div>
                ) : schedules.length === 0 ? (
                    <div className="text-center py-5">
                        <i className="bi bi-calendar-x fs-1 text-muted"></i>
                        <h5 className="mt-3">No installments found</h5>
                        <p className="text-muted">
                            Add an installment schedule to get started.
                        </p>
                    </div>
                ) : (
                    <div className="table-responsive">
                        <table className="table align-middle">
                            <thead>
                                <tr>
                                    <th>Schedule ID</th>
                                    <th>Patient</th>
                                    <th>Treatment</th>
                                    <th>Due Date</th>
                                    <th>Due Amount</th>
                                    <th>Treatment Amount</th>
                                    <th>Notes</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {schedules.map((item) => (
                                    <tr key={item.ScheduleID}>
                                        <td>INS-{item.ScheduleID}</td>

                                        <td>
                                            <strong>{item.PatientName}</strong>
                                            <small className="d-block text-muted">
                                                {item.PatientCode}
                                            </small>
                                        </td>

                                        <td>
                                            {item.TypeName}
                                            <small className="d-block text-muted">
                                                Treatment #{item.TreatmentID}
                                            </small>
                                        </td>

                                        <td>{formatDate(item.DueDate)}</td>
                                        <td>{formatAmount(item.DueAmount)}</td>
                                        <td>{formatAmount(item.AgreedAmount)}</td>
                                        <td>{item.Notes || "—"}</td>

                                        <td>
                                            <button
                                                className="btn btn-sm btn-outline-primary"
                                                title="Edit schedule"
                                                onClick={() =>
                                                    navigate(`/installments/edit/${item.ScheduleID}`)
                                                }
                                            >
                                                <i className="bi bi-pencil"></i>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Installments;
