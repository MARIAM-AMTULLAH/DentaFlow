
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

function Treatments() {
    const navigate = useNavigate();

    const [treatments, setTreatments] = useState([]);
    const [types, setTypes] = useState([]);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");
    const [type, setType] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchTreatments = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/treatments", {
                params: { search, status, type }
            });

            setTreatments(response.data);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load treatments.");
        } finally {
            setLoading(false);
        }
    };

    const fetchTypes = async () => {
        try {
            const response = await api.get("/treatments/options");
            setTypes(response.data.treatmentTypes || []);
        } catch (err) {
            console.error("Unable to load treatment types:", err);
        }
    };

    useEffect(() => {
        fetchTypes();
    }, []);

    useEffect(() => {
        fetchTreatments();
    }, [search, status, type]);

    const formatDate = (date) => {
        if (!date) return "—";
        return new Date(date).toLocaleDateString();
    };

    const formatAmount = (amount) =>
        Number(amount).toLocaleString("en-PK", {
            style: "currency",
            currency: "PKR",
            maximumFractionDigits: 2
        });

    const resetFilters = () => {
        setSearch("");
        setStatus("");
        setType("");
    };

    return (
        <div className="treatment-page">
            <div className="page-heading">
                <div>
                    <h2>Treatment Management</h2>
                    <p>Manage patient treatments and treatment records.</p>
                </div>

                <button
                    className="btn btn-primary"
                    onClick={() => navigate("/treatments/add")}
                >
                    <i className="bi bi-plus-lg me-2"></i>
                    Add Treatment
                </button>
            </div>

            <div className="treatment-filter-card">
                <div className="row g-3">
                    <div className="col-md-4">
                        <label className="form-label">Search Patient</label>
                        <input
                            className="form-control"
                            placeholder="Search by name or patient code"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <div className="col-md-3">
                        <label className="form-label">Treatment Type</label>
                        <select
                            className="form-select"
                            value={type}
                            onChange={(e) => setType(e.target.value)}
                        >
                            <option value="">All Types</option>
                            {types.map((item) => (
                                <option
                                    key={item.TreatmentTypeID}
                                    value={item.TreatmentTypeID}
                                >
                                    {item.TypeName}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="col-md-3">
                        <label className="form-label">Status</label>
                        <select
                            className="form-select"
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                        >
                            <option value="">All Statuses</option>
                            <option value="Pending">Pending</option>
                            <option value="Ongoing">Ongoing</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                        </select>
                    </div>

                    <div className="col-md-2 d-flex align-items-end">
                        <button
                            className="btn btn-outline-secondary w-100"
                            onClick={resetFilters}
                        >
                            Reset
                        </button>
                    </div>
                </div>
            </div>

            <div className="treatment-table-card">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="mb-0">Treatment Records</h5>
                    <span className="text-muted">
                        {treatments.length} records
                    </span>
                </div>

                {loading ? (
                    <div className="text-center py-5">
                        <div className="spinner-border text-primary"></div>
                        <p className="mt-2">Loading treatments...</p>
                    </div>
                ) : error ? (
                    <div className="alert alert-danger">{error}</div>
                ) : treatments.length === 0 ? (
                    <div className="text-center py-5">
                        <i className="bi bi-clipboard-x fs-1 text-muted"></i>
                        <h5 className="mt-3">No treatments found</h5>
                        <p className="text-muted">
                            Add a treatment or change your filters.
                        </p>
                    </div>
                ) : (
                    <div className="table-responsive">
                        <table className="table align-middle">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Patient</th>
                                    <th>Treatment</th>
                                    <th>Dentist</th>
                                    <th>Amount</th>
                                    <th>Start Date</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {treatments.map((item) => (
                                    <tr key={item.TreatmentID}>
                                        <td>TR-{item.TreatmentID}</td>

                                        <td>
                                            <strong>{item.PatientName}</strong>
                                            <small className="d-block text-muted">
                                                {item.PatientCode}
                                            </small>
                                        </td>

                                        <td>{item.TypeName}</td>
                                        <td>{item.DentistName || "Not assigned"}</td>
                                        <td>{formatAmount(item.AgreedAmount)}</td>
                                        <td>{formatDate(item.StartDate)}</td>

                                        <td>
                                            <span className={`treatment-status status-${item.TreatmentStatus.toLowerCase()}`}>
                                                {item.TreatmentStatus}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="d-flex gap-2">
                                                <button
                                                    className="btn btn-sm btn-outline-info"
                                                    title="View"
                                                    onClick={() =>
                                                        navigate(`/treatments/view/${item.TreatmentID}`)
                                                    }
                                                >
                                                    <i className="bi bi-eye"></i>
                                                </button>

                                                <button
                                                    className="btn btn-sm btn-outline-primary"
                                                    title="Edit"
                                                    onClick={() =>
                                                        navigate(`/treatments/edit/${item.TreatmentID}`)
                                                    }
                                                >
                                                    <i className="bi bi-pencil"></i>
                                                </button>
                                            </div>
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

export default Treatments;
