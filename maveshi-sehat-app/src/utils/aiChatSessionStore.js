let sessionMessages = {
  farmer: null,
  vet: null,
};

export const getSessionAiMessages = (role) => {
  const key = (role === 'vet' || role === 'veterinarian') ? 'vet' : 'farmer';
  return sessionMessages[key];
};

export const setSessionAiMessages = (role, msgs) => {
  const key = (role === 'vet' || role === 'veterinarian') ? 'vet' : 'farmer';
  sessionMessages[key] = msgs;
};

export const clearSessionAiMessages = (role = null) => {
  if (role) {
    const key = (role === 'vet' || role === 'veterinarian') ? 'vet' : 'farmer';
    sessionMessages[key] = null;
  } else {
    sessionMessages.farmer = null;
    sessionMessages.vet = null;
  }
};
