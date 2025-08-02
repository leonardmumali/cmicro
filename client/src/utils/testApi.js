import api from "./api";

export const testApiConnection = async () => {
  try {
    const response = await api.get("/api/health");
    console.log("API Health Check:", response.data);
    return true;
  } catch (error) {
    console.error("API Connection Error:", error);
    return false;
  }
};

export const testLogin = async (credentials) => {
  try {
    const response = await api.post("/api/auth/login", credentials);
    console.log("Login Test Response:", response.data);
    return response.data;
  } catch (error) {
    console.error("Login Test Error:", error.response?.data || error.message);
    return null;
  }
};
