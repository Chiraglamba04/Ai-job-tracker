const BASE_URL = import.meta.env.VITE_API_URL || '/api';

/**
 * Standardized API client fetching helper.
 * Automatically injects the Authorization JWT token if present.
 */
export const apiCall = async (endpoint, options = {}) => {
  const token = localStorage.getItem('token');
  
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  if (options.body && typeof options.body === 'object') {
    config.body = JSON.stringify(options.body);
  }

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      // Return details in error
      const error = new Error(data.error || 'Something went wrong with the request.');
      error.status = response.status;
      error.details = data.details;
      throw error;
    }

    return data;
  } catch (error) {
    console.error(`[API ERROR] Failure on: ${endpoint}`, error.message);
    throw error;
  }
};

export const authAPI = {
  register: (name, email, password) => 
    apiCall('/auth/register', { method: 'POST', body: { name, email, password } }),
  
  login: (email, password) => 
    apiCall('/auth/login', { method: 'POST', body: { email, password } }),
  
  getMe: () => 
    apiCall('/auth/me', { method: 'GET' }),
};

export const applicationsAPI = {
  getAll: () => 
    apiCall('/applications', { method: 'GET' }),
  
  create: (applicationData) => 
    apiCall('/applications', { method: 'POST', body: applicationData }),
  
  update: (id, applicationData) => 
    apiCall(`/applications/${id}`, { method: 'PUT', body: applicationData }),
  
  reorder: (orders) => 
    apiCall('/applications/reorder', { method: 'PUT', body: { orders } }),
  
  delete: (id) => 
    apiCall(`/applications/${id}`, { method: 'DELETE' }),
};

export const aiAPI = {
  scan: (resumeText, jobDescription, applicationId = null) => 
    apiCall('/ai/scan', { method: 'POST', body: { resumeText, jobDescription, applicationId } }),
};
