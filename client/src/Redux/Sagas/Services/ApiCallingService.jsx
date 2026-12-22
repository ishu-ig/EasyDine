// Deduplicate concurrent identical GET requests (e.g. StrictMode double-mounts or multiple components)
const inFlightGets = new Map();

function getAuthHeaders(includeJson = true) {
    const headers = {};
    if (includeJson) headers["content-type"] = "application/json";
    const token = localStorage.getItem("token");
    if (token) headers["authorization"] = token;
    return headers;
}

export async function createRecord(collection, payload) {
    try {
        let response = await fetch(`${process.env.REACT_APP_BACKEND_SERVER}/api/${collection}`, {
            method: "POST",
            headers: getAuthHeaders(true),
            body: JSON.stringify(payload)
        })
        return await response.json()
    } catch (error) {
        console.log(error)
    }
}

export async function createMultiPartRecord(collection, payload) {
    try {
        let response = await fetch(`${process.env.REACT_APP_BACKEND_SERVER}/api/${collection}`, {
            method: "POST",
            headers: getAuthHeaders(false),
            body: payload
        })
        return await response.json()
    } catch (error) {
        console.log(error)
    }
}

export async function getRecord(collection) {
    const userId = localStorage.getItem("userid");
    let url = `${process.env.REACT_APP_BACKEND_SERVER}/api/${collection}`

    if (collection === "cart" || collection === "wishlist" || collection === "address") {
        if (!userId) return { result: "Done", data: [] };
        url = `${process.env.REACT_APP_BACKEND_SERVER}/api/${collection}/${userId}`
    }
    else if (
        (collection === "checkout" || collection === "booking") &&
        localStorage.getItem("role") === "Buyer"
    ) {
        if (!userId) return { result: "Done", data: [] };
        url = `${process.env.REACT_APP_BACKEND_SERVER}/api/${collection}/user/${userId}`
    }

    if (inFlightGets.has(url)) {
        return inFlightGets.get(url);
    }

    const requestPromise = (async () => {
        try {
            let response = await fetch(url, {
                method: "GET",
                headers: getAuthHeaders(true)
            })
            if (!response.ok) {
                throw new Error(`HTTP ${response.status} for ${url}`);
            }
            return await response.json()
        } catch (error) {
            console.log(error)
            return { result: "Fail", data: [] }
        } finally {
            inFlightGets.delete(url);
        }
    })();

    inFlightGets.set(url, requestPromise);
    return requestPromise;
}

export async function updateRecord(collection, payload) {
    try {
        let response = await fetch(`${process.env.REACT_APP_BACKEND_SERVER}/api/${collection}/${payload._id}`, {
            method: "PUT",
            headers: {
                "content-type": "application/json",
                "authorization": localStorage.getItem("token")
            },
            body: JSON.stringify(payload)
        })
        return await response.json()
    } catch (error) {
        console.log(error)
    }
}

export async function updateMultiPartRecord(collection, payload) {
    try {
        let response = await fetch(`${process.env.REACT_APP_BACKEND_SERVER}/api/${collection}/${payload.get("_id")}`, {
            method: "PUT",
            headers: {
                "authorization": localStorage.getItem("token")
            },
            body: payload
        })
        return await response.json()
    } catch (error) {
        console.log(error)
    }
}

export async function deleteRecord(collection, payload) {
    try {
        let response = await fetch(`${process.env.REACT_APP_BACKEND_SERVER}/api/${collection}/${payload._id}`, {
            method: "DELETE",
            headers: {
                "content-type": "application/json",
                "authorization": localStorage.getItem("token")
            }
        })
        return await response.json()
    } catch (error) {
        console.log(error)
    }
}