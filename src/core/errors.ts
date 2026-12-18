/*

forbidden             403
not_found             404
invalid_request       400
needs_clarification   409

*/

export type ErrorCode = "forbidden" | "not_found" | "invalid_request" | "needs_clarification"

const HTTP_STATUS: Record<ErrorCode, number> = {
    forbidden: 403,
    not_found: 404,
    invalid_request: 400,
    needs_clarification: 409,
}

//tools will only throw this error
//otherwise it will say bug or throw 500
export class ToolError extends Error {
    code : ErrorCode
    constructor(code: ErrorCode, message: string){
        super(message)
        this.code = code
    }
    get httpStatus(){
        return HTTP_STATUS[this.code]
    }
}

export const forbidden = (m: string) => new ToolError("forbidden", m)
export const notFound = (m: string) => new ToolError("not_found", m)
export const invalid = (m: string) => new ToolError("invalid_request", m)
export const clarify = (m: string) => new ToolError("needs_clarification", m)