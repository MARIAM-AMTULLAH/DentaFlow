
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

function Patients() {

    const navigate = useNavigate();

    const [patients, setPatients] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedPatient, setSelectedPatient] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Retrieve all patients
    const fetchPatients = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/patients");

            if (response.data.success) {
                setPatients(response.data.patients);
            }

        } catch (err) {
            console.error("Patient loading error:", err);

            setError("Unable to load patient records.");

        } finally {
            setLoading(false);
        }
    };

    // Load patients when page opens
    useEffect(() => {
        fetchPatients();
    }, []);

    // Search patients
    const handleSearch = async (e) => {
        e.preventDefault();

        if (!searchTerm.trim()) {
            fetchPatients();
            return;
        }

        try {
            setLoading(true);
            setError("");

            const response = await api.get("/patients/search", {
                params: {
                    term: searchTerm.trim()
                }
            });

            if (response.data.success) {
                setPatients(response.data.patients);
            }

        } catch (err) {
            console.error("Patient search error:", err);

            setError("Unable to search patient records.");

        } finally {
            setLoading(false);
        }
    };

    // Reset search
    const handleReset = () => {
        setSearchTerm("");
        setSelectedPatient(null);
        fetchPatients();
    };

    // View individual patient
    const handleView = (id) => {
      navigate(`/patients/view/${id}`);
    };

    // Format registration date
    const formatDate = (date) => {
        if (!date) return "—";

        return new Date(date).toLocaleDateString("en-PK");
    };

    return (
        <div className="patients-page">

            {/* Page Heading */}

            <div className="page-heading patient-heading">

                <div>
                    <h2>Patient Management</h2>

                    <p>
                        Manage and view all registered clinic patients.
                    </p>
                </div>

                <button
                    className="btn btn-success add-patient-btn"
                    onClick={() => navigate("/patients/add")}
                >
                    <i className="bi bi-plus-lg me-2"></i>
                    Add New Patient
                </button>

            </div>


            {/* Patient Summary */}

            <div className="patient-summary-card">

                <div className="patient-summary-icon">
                    <i className="bi bi-people"></i>
                </div>

                <div>
                    <h3>{patients.length}</h3>
                    <p>Patients displayed</p>
                </div>

            </div>


            {/* Search Section */}

            <div className="content-card patient-table-card">

                <div className="patient-toolbar">

                    <div>
                        <h5>Patient Records</h5>

                        <p className="text-muted">
                            Search and manage patient information.
                        </p>
                    </div>

                    <form
                        className="patient-search"
                        onSubmit={handleSearch}
                    >

                        <div className="search-input-wrapper">

                            <i className="bi bi-search"></i>

                            <input
                                type="text"
                                className="form-control"
                                placeholder="Search name, code or phone..."
                                value={searchTerm}
                                onChange={(e) =>
                                    setSearchTerm(e.target.value)
                                }
                            />

                        </div>

                        <button
                            type="submit"
                            className="btn btn-success"
                        >
                            Search
                        </button>

                        <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={handleReset}
                        >
                            Reset
                        </button>

                    </form>

                </div>


                {/* Error Message */}

                {error && (
                    <div className="alert alert-danger">
                        {error}
                    </div>
                )}


                {/* Loading */}

                {loading ? (

                    <div className="text-center p-5">

                        <div className="spinner-border text-success"></div>

                        <p className="mt-2">
                            Loading patient records...
                        </p>

                    </div>

                ) : patients.length === 0 ? (

                    /* Empty State */

                    <div className="empty-patients">

                        <i className="bi bi-person-exclamation"></i>

                        <h5>No Patients Found</h5>

                        <p>
                            No patient records match your search.
                        </p>

                    </div>

                ) : (

                    /* Patient Table */

                    <div className="table-responsive">

                        <table className="table patient-table align-middle">

                            <thead>
                                <tr>
                                    <th>Patient Code</th>
                                    <th>Patient Name</th>
                                    <th>Gender</th>
                                    <th>Phone</th>
                                    <th>Registration Date</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>

                                {patients.map((patient) => (

                                    <tr key={patient.PatientID}>

                                        <td>
                                            <strong>
                                                {patient.PatientCode}
                                            </strong>
                                        </td>

                                        <td>{patient.FullName}</td>

                                        <td>{patient.Gender || "—"}</td>

                                        <td>{patient.Phone || "—"}</td>

                                        <td>
                                            {formatDate(patient.RegistrationDate)}
                                        </td>

                                        <td>

                                            <span
                                                className={
                                                    patient.IsActive
                                                        ? "status-badge status-active"
                                                        : "status-badge status-inactive"
                                                }
                                            >
                                                {patient.IsActive
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>

                                        </td>

                                        <td>

                                            <div className="patient-actions">

                                                <button
                                                    type="button"
                                                    className="action-btn view-btn"
                                                    title="View patient"
                                                    onClick={() => handleView(patient.PatientID)}
                                                >
                                                    <i className="bi bi-eye"></i>
                                                </button>

                                                <button
                                                    type="button"
                                                    className="action-btn edit-btn"
                                                    title="Edit patient"
                                                    onClick={() =>
                                                        navigate(
                                                            `/patients/edit/${patient.PatientID}`
                                                        )
                                                    }
                                                >
                                                    <i className="bi bi-pencil-square"></i>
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


            {/* Selected Patient Details */}

            {selectedPatient && (

                <div className="content-card patient-details-card">

                    <div className="details-heading">

                        <div>
                            <h5>Patient Details</h5>
                            <p className="text-muted">
                                {selectedPatient.PatientCode}
                            </p>
                        </div>

                        <button
                            className="btn-close"
                            type="button"
                            onClick={() => setSelectedPatient(null)}
                        ></button>

                    </div>

                    <div className="row g-3">

                        <div className="col-md-4">
                            <small>Full Name</small>
                            <p>{selectedPatient.FullName}</p>
                        </div>

                        <div className="col-md-4">
                            <small>Gender</small>
                            <p>{selectedPatient.Gender || "—"}</p>
                        </div>

                        <div className="col-md-4">
                            <small>Date of Birth</small>
                            <p>{formatDate(selectedPatient.DateOfBirth)}</p>
                        </div>

                        <div className="col-md-4">
                            <small>Phone</small>
                            <p>{selectedPatient.Phone || "—"}</p>
                        </div>

                        <div className="col-md-4">
                            <small>Email</small>
                            <p>{selectedPatient.Email || "—"}</p>
                        </div>

                        <div className="col-md-4">
                            <small>Address</small>
                            <p>{selectedPatient.Address || "—"}</p>
                        </div>

                    </div>

                </div>

            )}

        </div>
    );
}

export default Patients;
