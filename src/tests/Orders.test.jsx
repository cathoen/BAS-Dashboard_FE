import { render, screen, waitFor } from "@testing-library/react";
import Orders from "../pages/Orders";
import * as auth from "../utils/auth";

// mock sidebar
jest.mock("../components/Sidebar", () => ({
  __esModule: true,
  default: () => <div data-testid="sidebar">Sidebar</div>,
}));

// mock auth utils
jest.mock("../utils/auth", () => ({
  getToken: jest.fn(() => "fake-test-token"),
}));

// mock lucide-react icons
jest.mock("lucide-react", () => ({
  Euro: () => <div data-testid="icon-euro">Euro</div>,
  ShoppingCart: () => <div data-testid="icon-cart">Cart</div>,
  Truck: () => <div data-testid="icon-truck">Truck</div>,
  CheckCircle: () => <div data-testid="icon-check">Check</div>,
  Search: () => <div data-testid="icon-search">Search</div>,
  ChevronDown: () => <div data-testid="icon-down">Down</div>,
  ChevronLeft: () => <div data-testid="icon-left">Left</div>,
  ChevronRight: () => <div data-testid="icon-right">Right</div>,
}));

// define dummy data
const MOCK_STATS = {
  totalRevenue: "€50.000",
  pendingOrders: 5,
  shippedOrders: 10,
  deliveredOrders30d: 25,
};

const MOCK_TABLE = [
  {
    uuid: "1",
    orderId: "ORD-1001",
    customerName: "Acme Corp",
    salesPersonName: "Alice Sales",
    placedAt: "2025-11-15T10:00:00",
    status: "Pending",
    totalValue: 1500.0,
    currency: "EUR",
  },
  {
    uuid: "2",
    orderId: "ORD-1002",
    customerName: "Globex Inc",
    salesPersonName: "Bob Sales",
    placedAt: "2025-11-14T14:30:00",
    status: "Delivered",
    totalValue: 3000.0,
    currency: "USD",
  },
];

describe("Orders Page", () => {
  beforeEach(() => {
    // mock global fetch function
    global.fetch = jest.fn((url) => {
      if (url.includes("/orders/stats")) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(MOCK_STATS),
        });
      }
      if (url.includes("/orders/table")) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(MOCK_TABLE),
        });
      }
      return Promise.reject(new Error("Unknown URL"));
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("shows loading state initially", () => {
    global.fetch.mockImplementation(() => new Promise(() => {}));
    render(<Orders />);
    expect(screen.getByText(/Loading dashboard/i)).toBeInTheDocument();
  });

  it("renders table data correctly", async () => {
    render(<Orders />);

    // wait for loading to finish
    await waitFor(() => {
      expect(screen.queryByText(/Loading dashboard/i)).not.toBeInTheDocument();
    });

    // check Table Data 
    expect(screen.getByText("ORD-1001")).toBeInTheDocument();
    expect(screen.getByText("Acme Corp")).toBeInTheDocument();
    expect(screen.getByText("Alice Sales")).toBeInTheDocument();
    
    // check status badge text
    expect(screen.getByText("Pending")).toBeInTheDocument();
    expect(screen.getByText("Delivered")).toBeInTheDocument();
  });

  it("handles empty table gracefully", async () => {
    global.fetch.mockImplementation((url) => {
      if (url.includes("/orders/table")) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve([]), 
        });
      }
      // return stats to prevent crashes even if unused
      if (url.includes("/orders/stats")) {
         return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(MOCK_STATS),
        });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });

    render(<Orders />);

    await waitFor(() => {
      expect(screen.queryByText(/Loading dashboard/i)).not.toBeInTheDocument();
    });

    expect(screen.getByText(/No orders found/i)).toBeInTheDocument();
  });
});