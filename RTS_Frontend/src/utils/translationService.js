
import axios from "axios";

const baseUrl = import.meta.env.VITE_BASE_URL;

export const translateText = async (text, source, target, signal) => {
    if (!text?.trim() || source === target) return text;
    const response = await axios.post(`${baseUrl}/api/auth/translate`, { text: text.trim(), source, target }, { signal, timeout: 15000 });
    return response.data?.data?.translatedText || text;
};
