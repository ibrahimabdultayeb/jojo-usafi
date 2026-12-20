import { createContext } from "react";
import { feedbackCopy } from "./feedback";

export const FeedbackContext = createContext(feedbackCopy.en);
