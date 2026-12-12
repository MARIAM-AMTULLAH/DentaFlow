
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { formatMoney } from "../utils/auth";

function PatientDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [patient, setPatient] = useState(null);
    const [history, setHistory] = useState({ treatments: [], payments: [], canSeePayments: true });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchPatient = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await api.get(`/patients/${id}`);
                const data = response.data.patient || response.data;

                if (!data.PatientID) {
                    throw new Error("Patient information not found.");
                }

                setPatient(data);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to load patient details."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchPatient();

        api.get(`/patients/${id}/history`)
            .then(res => setHistory(res.data))
            .catch(() => {});
    }, [id]);

    const formatDate = (date) => {
        if (!date) return "Not provided";

        return new Date(date).toLocaleDateString("en-GB");
    };

    if (loading) {
        return (
            <div className="container py-5 text-center">
                <div className="spinner-border text-info" />
                <p className="mt-3">Loading patient details...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container py-5">
                <div className="alert alert-danger">{error}</div>
                <button
                    className="btn btn-secondary"
                    onClick={() => navigate("/patients")}
                >
                    Back to Patients
                </button>
            </div>
        );
    }

    if (!patient) return null;

    return (
        <div className="container-fluid patient-details-page">

            <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
                <div>
                    <h2 className="fw-bold mb-1">Patient Details</h2>
                    <p className="text-muted mb-0">
                        View complete patient information
                    </p>
                </div>

                <button
                    className="btn btn-outline-secondary"
                    onClick={() => navigate("/patients")}
                >
                    <i className="bi bi-arrow-left me-2"></i>
                    Back to Patients
                </button>
            </div>

            <div className="card border-0 shadow-sm mb-4">
                <div className="card-body p-4">
                    <div className="d-flex align-items-center flex-wrap gap-3">

                        <div className="patient-profile-avatar">
                            <i className="bi bi-person-fill"></i>
                        </div>

                        <div className="flex-grow-1">
                            <h3 className="fw-bold mb-1">
                                {patient.FullName}
                            </h3>

                            <p className="text-muted mb-2">
                                Patient ID: {patient.PatientCode}
                            </p>

                            <span className={`badge ${
                                patient.IsActive
                                    ? "bg-success"
                                    : "bg-secondary"
                            }`}>
                                {patient.IsActive ? "Active" : "Inactive"}
                            </span>
                        </div>

                        <button
                            className="btn btn-info text-white"
                            onClick={() =>
                                navigate(`/patients/edit/${patient.PatientID}`)
                            }
                        >
                            <i className="bi bi-pencil me-2"></i>
                            Edit Patient
                        </button>

                    </div>
                </div>
            </div>

            <div className="row g-4">

                <div className="col-lg-6">
                    <div className="card border-0 shadow-sm h-100">
                        <div className="card-body p-4">
                            <h5 className="fw-bold mb-4">
                                <i className="bi bi-person-lines-fill me-2 text-info"></i>
                                Personal Information
                            </h5>

                            <DetailField label="Full Name" value={patient.FullName} />
                            <DetailField label="Gender" value={patient.Gender} />
                            <DetailField label="Date of Birth" value={formatDate(patient.DateOfBirth)} />
                            <DetailField label="Patient Code" value={patient.PatientCode} />
                            <DetailField label="Registration Date" value={formatDate(patient.RegistrationDate)} />
                        </div>
                    </div>
                </div>

                <div className="col-lg-6">
                    <div className="card border-0 shadow-sm h-100">
                        <div className="card-body p-4">
                            <h5 className="fw-bold mb-4">
                                <i className="bi bi-telephone me-2 text-info"></i>
                                Contact Information
                            </h5>

                            <DetailField label="Phone Number" value={patient.Phone} />
                            <DetailField label="Email Address" value={patient.Email} />
                            <DetailField label="Address" value={patient.Address} />
                        </div>
                    </div>
                </div>

                <div className="col-12">
                    <div className="card border-0 shadow-sm">
                        <div className="card-body p-4">
                            <h5 className="fw-bold mb-3">
                                <i className="bi bi-clipboard2-pulse me-2 text-info"></i>
                                Treatment History
                            </h5>

                            <div className="table-responsive">
                                <table className="table table-hover align-middle mb-0">
                                    <thead className="table-light">
                                        <tr>
                                            <th>Type</th>
                                            <th>Status</th>
                                            <th>Agreed</th>
                                            {history.canSeePayments && <th>Paid</th>}
                                            {history.canSeePayments && <th>Remaining</th>}
                                            <th></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {history.treatments.map(t => (
                                            <tr key={t.TreatmentID}>
                                                <td>{t.TypeName}</td>
                                                <td>{t.TreatmentStatus}</td>
                                                <td>{formatMoney(t.AgreedAmount)}</td>
                                                {history.canSeePayments && <td>{formatMoney(t.TotalPaid)}</td>}
                                                {history.canSeePayments && (
                                                    <td className={t.RemainingBalance > 0 ? "text-danger fw-bold" : "text-success"}>
                                                        {formatMoney(t.RemainingBalance)}
                                                    </td>
                                                )}
                                                <td>
                                                    <Link to={`/treatments/view/${t.TreatmentID}`}
                                                        className="btn btn-sm btn-outline-primary">View</Link>
                                                </td>
                                            </tr>
                                        ))}
                                        {history.treatments.length === 0 && (
                                            <tr><td colSpan="6" className="text-center text-muted p-3">
                                                No treatments recorded for this patient.
                                            </td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="col-12">
                    <div className="card border-0 shadow-sm">
                        <div className="card-body p-4">
                            <h5 className="fw-bold mb-3">
                                <i className="bi bi-cash-stack me-2 text-info"></i>
                                Payment History
                            </h5>

                            {!history.canSeePayments ? (
                                <p className="text-muted mb-0">
                                    Payment information is not available for your role.
                                </p>
                            ) : (
                                <div className="table-responsive">
                                    <table className="table table-hover align-middle mb-0">
                                        <thead className="table-light">
                                            <tr>
                                                <th>Date</th>
                                                <th>Amount</th>
                                                <th>Method</th>
                                                <th>Status</th>
                                                <th></th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {history.payments.map(p => (
                                                <tr key={p.PaymentID}>
                                                    <td>{new Date(p.PaymentDate).toLocaleDateString("en-GB")}</td>
                                                    <td>{formatMoney(p.Amount)}</td>
                                                    <td>{p.PaymentMethod}</td>
                                                    <td>
                                                        <span className={`badge ${p.PaymentStatus === "Active" ? "bg-success" : "bg-secondary"}`}>
                                                            {p.PaymentStatus}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <Link to={`/payments/receipt/${p.PaymentID}`}
                                                            className="btn btn-sm btn-outline-primary">Receipt</Link>
                                                    </td>
                                                </tr>
                                            ))}
                                            {history.payments.length === 0 && (
                                                <tr><td colSpan="5" className="text-center text-muted p-3">
                                                    No payments recorded for this patient.
                                                </td></tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}

function DetailField({ label, value }) {
    return (
        <div className="d-flex justify-content-between gap-3 py-3 border-bottom">
            <span className="text-muted">{label}</span>
            <span className="fw-semibold text-end">
                {value || "Not provided"}
            </span>
        </div>
    );
}

export default PatientDetails;
