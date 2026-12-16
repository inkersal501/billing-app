import { NavLink, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { logout } from "@store/billsSlice";
import { FiLayers, FiLogOut } from "react-icons/fi";
import "./workspace.css";
export default function Navbar() {
  const { user } = useSelector((s) => s.bills);
  const dispatch = useDispatch(),
    navigate = useNavigate();
  return (
    <header className="billNav">
      <strong>
        <FiLayers />
        {user?.companyname || "BillingPro"}
      </strong>
      {user && (
        <>
          <nav>
            {[
              ["dashboard", "Dashboard"],
              ["daily-bills", "Bills"],
              ["products", "Products"],
              ...(user.role === "Admin" ? [["users", "Staff"]] : []),
            ].map(([path, label]) => (
              <NavLink key={path} to={"/bills/" + path}>
                {label}
              </NavLink>
            ))}
          </nav>
          <button
            onClick={() => {
              dispatch(logout());
              navigate("/bills", { replace: true });
            }}
            aria-label="Log out"
          >
            {user.name}
            <FiLogOut />
          </button>
        </>
      )}
    </header>
  );
}
