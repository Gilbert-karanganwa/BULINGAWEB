import Icon from "./Icon.jsx";
import logo from "../assets/logo3.png";
import { NAV_ITEMS } from "../data/stats.js";

export default function Sidebar({ open, page, onNavigate, onLogout, onClose }) {
  return (
    <>
      {open && <div className="backdrop" onClick={onClose} />}
      <aside className={"side" + (open ? "" : " closed")}>
        <div className="logo">
          <img src={logo} alt="Bulinga Technical Secondary School crest" />
        </div>

        
        <nav>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              className={"nav" + (page === item.key ? " on" : "")}
              onClick={() => onNavigate(item.key)}
            >
              <Icon name={item.key} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="side-foot">
          <button className="nav logout" onClick={onLogout}>
            <Icon name="logout" />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
