import { useEffect, useRef } from "react";
import { translateText } from "./translationService";

const useBilingualTranslation = (formik) => {
    const requests = useRef({});

    const handleTranslationChange = (e, englishField, marathiField) => {
        const { name, value } = e.target;
        const isEnglish = name === englishField;

        const source = isEnglish ? "en" : "mr";
        const target = isEnglish ? "mr" : "en";
        const targetField = isEnglish ? marathiField : englishField;
        const key = `${englishField}_${marathiField}`;

        formik.setFieldValue(name, value);

        const previous = requests.current[key];

        if (previous) {
            clearTimeout(previous.timer);
            previous.controller.abort();
        }

        if (!value.trim()) {
            formik.setFieldValue(targetField, "");
            delete requests.current[key];
            return;
        }

        const controller = new AbortController();

        const timer = setTimeout(async () => {
            try {
                const translatedText = await translateText(
                    value,
                    source,
                    target,
                    controller.signal
                );

                if (requests.current[key]?.controller === controller) {
                    formik.setFieldValue(targetField, translatedText);
                }
            } catch (error) {
                if (error.code !== "ERR_CANCELED" && error.name !== "CanceledError") {
                    console.error("Translation error:", error);
                }
            }
        }, 600);

        requests.current[key] = { timer, controller };
    };

    useEffect(() => {
        return () => {
            Object.values(requests.current).forEach(({ timer, controller }) => {
                clearTimeout(timer);
                controller.abort();
            });
        };
    }, []);

    return { handleTranslationChange };
};

export default useBilingualTranslation;