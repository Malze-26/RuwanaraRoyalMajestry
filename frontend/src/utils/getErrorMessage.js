export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
    if (error?.response?.data?.message) return error.response.data.message;
    if (error?.request) return 'Unable to reach the server. Please check your connection.';
    return fallback;
}

/** Turns the API's errors array into { fieldName: message }. */
export function getFieldErrors(error) {
    const list = error?.response?.data?.errors;
    if (!Array.isArray(list)) return {};
    return list.reduce((acc, item) => {
        if (item.field) acc[item.field] = item.message;
        return acc;
    }, {});
}