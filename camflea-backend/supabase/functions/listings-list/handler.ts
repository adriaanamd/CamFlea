// Keep the historical function path compatible while ensuring it uses the same ranked feed.
export {
  createIntelligenceFeedHandler as createListingsListHandler,
  type IntelligenceFeedDeps as ListingsListDeps,
} from "../intelligence-feed/handler.ts";
