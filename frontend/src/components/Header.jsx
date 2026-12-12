import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { getUser, clearSession } from "../utils/auth";

function Header() {
    const navigate = useNavigate();
    const user = getUser();

    const handleLogout = async () => {
        try {
            await api.post("/auth/logout");
        } catch {
            // ignore - we are logging out anyway
        }
        clearSession();
        navigate("/login", { replace: true });
    };

    return (
        <header className="top-header">
            <div>
                <h5>Smile With Dr. Asha Dental Clinic</h5>
                <p>Dental Clinic Management System</p>
            </div>

            <div className="header-right">
                <div className="profile">
                    <div className="profile-avatar">
                        {(user?.name || "U").charAt(0).toUpperCase()}
                    </div>

                    <div>
                        <strong>{user?.name || "User"}</strong>
                        <small>{user?.role || ""}</small>
                    </div>
                </div>

                <button className="btn btn-outline-danger btn-sm" type="button"
                    onClick={handleLogout}>
                    <i className="bi bi-box-arrow-right me-1"></i>
                    Logout
                </button>
            </div>
        </header>
    );
}

export default Header;
