export interface CreateTransactionInput {
    description: string;
    amount: number;
    type: 'income' | 'expense';
    category: string;
    date: string;
    accountId?: string;
}
export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
}
//# sourceMappingURL=types.d.ts.map