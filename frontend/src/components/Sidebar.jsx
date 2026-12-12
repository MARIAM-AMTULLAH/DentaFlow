
import { NavLink } from "react-router-dom";
import { getUser } from "../utils/auth";

function Sidebar() {
    const user = getUser();
    const role = user?.role;

    // roles: who can see the menu item
    const allMenuItems = [
        { name: "Dashboard", path: "/", icon: "bi-grid", roles: ["Administrator", "Receptionist", "Dentist"] },
        { name: "Patients", path: "/patients", icon: "bi-people", roles: ["Administrator", "Receptionist", "Dentist"] },
        { name: "Treatments", path: "/treatments", icon: "bi-clipboard2-pulse", roles: ["Administrator", "Receptionist", "Dentist"] },
        { name: "Installments", path: "/installments", icon: "bi-calendar-check", roles: ["Administrator", "Receptionist"] },
        { name: "Payments", path: "/payments", icon: "bi-cash-stack", roles: ["Administrator", "Receptionist"] },
        { name: "Expenses", path: "/expenses", icon: "bi-wallet2", roles: ["Administrator", "Receptionist"] },
        { name: "Staff", path: "/staff", icon: "bi-person-badge", roles: ["Administrator"] },
        { name: "Reports", path: "/reports", icon: "bi-bar-chart", roles: ["Administrator"] },
        { name: "User Management", path: "/users", icon: "bi-person-gear", roles: ["Administrator"] },
        { name: "Activity Logs", path: "/logs", icon: "bi-journal-text", roles: ["Administrator"] }
    ];

    const menuItems = allMenuItems.filter((item) => item.roles.includes(role));

    return (
        <aside className="sidebar">
            <div className="brand">
                <div className="brand-icon">
                    <i className="bi bi-heart-pulse"></i>
                </div>

                <div>
                    <h4>DentaFlow</h4>
                    <small>Dental Clinic System</small>
                </div>
            </div>

            <div className="clinic-name">
                Smile With Dr. Asha
            </div>

            <nav className="sidebar-menu">
                {menuItems.map((item) => (
                    <NavLink
                        key={item.name}
                        to={item.path}
                        end={item.path === "/"}
                        className={({ isActive }) =>
                            isActive ? "menu-link active" : "menu-link"
                        }
                    >
                        <i className={`bi ${item.icon}`}></i>
                        <span>{item.name}</span>
                        
                        
                    </NavLink>
            
                    
                ))}
            </nav>

            <NavLink to="/settings" className="sidebar-footer">
                <i className="bi bi-gear"></i>
                <span>Settings</span>
            </NavLink>
            
        </aside>
    );
}

export default Sidebar;
