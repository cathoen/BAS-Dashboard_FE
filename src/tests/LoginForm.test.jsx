import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LoginForm } from "../components/LoginForm";
import { useAlert } from "../context/AlertContext";
import { saveToken } from "../utils/auth";
import { BrowserRouter } from "react-router-dom";
import { useNavigate } from "react-router-dom";

// mock the dependencies
jest.mock("../utils/auth", () => ({
  saveToken: jest.fn(),
  saveUser: jest.fn(),
}));

jest.mock("../context/AlertContext", () => ({
  useAlert: jest.fn(),
}));

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: jest.fn(),
}));

function renderWithWrapper() {
  return render(
    <BrowserRouter>
      <LoginForm />
    </BrowserRouter>
  );
}

describe("LoginForm Component", () => {
  let mockShowAlert;
  let mockNavigate;

  beforeEach(() => {
    // reset the mocks
    mockShowAlert = jest.fn();
    mockNavigate = jest.fn();

    useAlert.mockReturnValue({ showAlert: mockShowAlert });
    useNavigate.mockReturnValue(mockNavigate);

    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  //render
  test("renders email & password inputs and login button", () => {
    renderWithWrapper();

    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Password/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /login/i })).toBeInTheDocument();
  });

  //input
  test("allows typing into email and password fields", () => {
    renderWithWrapper();

    const emailInput = screen.getByLabelText(/Email/i);
    const passInput = screen.getByLabelText(/Password/i);

    fireEvent.change(emailInput, { target: { value: "test@mail.com" } });
    fireEvent.change(passInput, { target: { value: "secret" } });

    expect(emailInput.value).toBe("test@mail.com");
    expect(passInput.value).toBe("secret");
  });

  //if login success
  test("successful login triggers saveToken and navigate", async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ token: "abc123" }),
    });

    renderWithWrapper();

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: "test@mail.com" },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: "123456" },
    });

    fireEvent.click(screen.getByRole("button", { name: /login/i }));

    await waitFor(() => {
      expect(saveToken).toHaveBeenCalledWith("abc123");
      expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
    });
  });

  // if login failed
  test("failed login shows alert with error message", async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ message: "Invalid credentials" }),
    });

    renderWithWrapper();

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: "wrong@mail.com" },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: "wrongpass" },
    });

    fireEvent.click(screen.getByRole("button", { name: /login/i }));

    await waitFor(() => {
      expect(mockShowAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: "error",
          title: "Login Failed",
          message: "Invalid credentials",
        })
      );
    });
  });

  // when loading
  test("button shows 'Logging in...' during submit", async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ token: "abc123" }),
    });

    renderWithWrapper();

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: "test@mail.com" },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: "123456" },
    });

    const button = screen.getByRole("button", { name: /login/i });
    fireEvent.click(button);

    expect(button).toHaveTextContent("Logging in...");

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalled();
    });
  });

  // input validation email empty
  test("shows error when email is empty", async () => {
    renderWithWrapper();

    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: "123456" },
    });

    fireEvent.click(screen.getByRole("button", { name: /login/i }));

    expect(await screen.findByTestId("error-message")).toHaveTextContent("Email is required");
  });

  // input validation password empty
  test("shows error when password is empty", async () => {
    renderWithWrapper();

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: "test@mail.com" },
    });

    fireEvent.click(screen.getByRole("button", { name: /login/i }));

    expect(await screen.findByTestId("error-message")).toHaveTextContent("Password is required");
  });

  // input validation email format
  test("shows error when email format is invalid", async () => {
    renderWithWrapper();

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: "invalid-email" },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: "123456" },
    });

    fireEvent.click(screen.getByRole("button", { name: /login/i }));

    await waitFor(() => {
        expect(screen.getByTestId("error-message")).toHaveTextContent(
            "Invalid email format"
        );
    });
  });

  // input validation password empty
  test("shows error when password is less than 6 characters", async () => {
    renderWithWrapper();

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: "test@mail.com" },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: "123" },
    });

    fireEvent.click(screen.getByRole("button", { name: /login/i }));

    expect(
      await screen.findByText("Password must be at least 6 characters")
    ).toBeInTheDocument();
  });
});
