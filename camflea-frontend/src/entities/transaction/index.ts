export type {
  Transaction,
  TransactionAction,
  TransactionActor,
  TransactionStatus,
} from "./model/transaction";
export { allowedTransactionActions, canTakeTransactionAction } from "./lib/transitions";
