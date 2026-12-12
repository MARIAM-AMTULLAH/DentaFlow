
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

function TreatmentDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [treatment, setTreatment] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchTreatment = async () => {
            try {
                const response = await api.get(`/treatments/${id}`);
                setTreatment(response.data);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load treatment details."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchTreatment();
    }, [id]);

    const formatDate = (date) =>
        date ? new Date(date).toLocaleDateString() : "Not specified";

    const formatAmount = (amount) =>
        Number(amount).toLocaleString("en-PK", {
            style: "currency",
            currency: "PKR"
        });

    if (loading) {
        return <div className="text-center p-5">Loading details...</div>;
    }

    if (error || !treatment) {
        return (
            <div className="alert alert-danger m-4">
                {error || "Treatment not found."}
                <button
                    className="btn btn-link"
                    onClick={() => navigate("/treatments")}
                >
                    Back to treatments
                </button>
            </div>
        );
    }

    return (
        <div className="treatment-details-page">
            <div className="page-heading">
                <div>
                    <h2>Treatment Details</h2>
                    <p>Complete information for TR-{treatment.TreatmentID}</p>
                </div>

                <div className="d-flex gap-2">
                    <button
                        className="btn btn-outline-secondary"
                        onClick={() => navigate("/treatments")}
                    >
                        Back
                    </button>

                    <button
                        className="btn btn-primary"
                        onClick={() => navigate(`/treatments/edit/${id}`)}
                    >
                        <i className="bi bi-pencil me-2"></i>
                        Edit Treatment
                    </button>
                </div>
            </div>

            <div className="treatment-detail-banner">
                <div>
                    <span className="text-muted">Treatment Record</span>
                    <h3>TR-{treatment.TreatmentID}</h3>
                    <h5>{treatment.TypeName}</h5>
                    <p className="mb-0">{treatment.PatientName}</p>
                    <small>{treatment.PatientCode}</small>
                </div>

                <span className={`treatment-status status-${treatment.TreatmentStatus.toLowerCase()}`}>
                    {treatment.TreatmentStatus}
                </span>
            </div>

            <div className="row g-3 mt-2">
                <div className="col-md-6">
                    <div className="treatment-info-card">
                        <h5>Patient Information</h5>
                        <p><strong>Patient Name:</strong> {treatment.PatientName}</p>
                        <p><strong>Patient Code:</strong> {treatment.PatientCode}</p>
                        <p><strong>Patient ID:</strong> {treatment.PatientID}</p>
                    </div>
                </div>

                <div className="col-md-6">
                    <div className="treatment-info-card">
                        <h5>Treatment Information</h5>
                        <p><strong>Type:</strong> {treatment.TypeName}</p>
                        <p><strong>Dentist:</strong> {treatment.DentistName || "Not assigned"}</p>
                        <p><strong>Description:</strong> {treatment.Description || "No description"}</p>
                    </div>
                </div>

                <div className="col-md-6">
                    <div className="treatment-info-card">
                        <h5>Financial Information</h5>
                        <h3 className="treatment-amount">
                            {formatAmount(treatment.AgreedAmount)}
                        </h3>
                        <p className="text-muted mb-0">Agreed Treatment Amount</p>
                    </div>
                </div>

                <div className="col-md-6">
                    <div className="treatment-info-card">
                        <h5>Schedule Information</h5>
                        <p><strong>Start Date:</strong> {formatDate(treatment.StartDate)}</p>
                        <p><strong>End Date:</strong> {formatDate(treatment.EndDate)}</p>
                        <p><strong>Status:</strong> {treatment.TreatmentStatus}</p>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default TreatmentDetails;
