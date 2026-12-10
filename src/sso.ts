import { Context } from "hono"
import { XMLParser } from "fast-xml-parser"
import { CASResponse } from "./types"

const SSO_URL = "https://sso.ui.ac.id/cas" as const
const parser = new XMLParser({ ignoreAttributes: true, removeNSPrefix: true })

export async function redirectToSso<T extends Context>(c: T): Promise<Response> {
	const serviceTicket = c.req.query("ticket")
	const loginEndpoint = `${SSO_URL}/login?service=${encodeURIComponent(new URL(c.req.url).origin + "/callback")}`

	if (!serviceTicket) return c.redirect(loginEndpoint, 302)

	return new Response("An unknown error occured while trying to redirect to the SSO server.", { status: 500 })
}

export async function ssoCallback<T extends Context>(c: T): Promise<Response> {
	const serviceTicket = c.req.query("ticket")
	const validateEndpoint = `${SSO_URL}/serviceValidate?service=${encodeURIComponent(new URL(c.req.url).origin + "/callback")}&ticket=${serviceTicket}`

	try {
		const response = await fetch(validateEndpoint)
			.then(r => r.text())
			.then(t => {
				if (t.includes("Bad Request")) throw new Error("400")
				return parser.parse(t) as CASResponse | undefined
			})
			.then(data => {
				if (!data) throw new Error("empty")
				return data.serviceResponse
			})

		if (response) {
			return new Response(JSON.stringify(response), {
				headers: { "Content-Type": "application/json" }
			})
		}
	} catch (err) {
		if (!(err instanceof Error)) return new Response("An error occured while trying to verify the SSO callback.", { status: 502 })

		if (err.message === "400") return new Response("CAS server responded with \"400 Bad Request\". This application can only be used for localhost-origin authentication.", { status: 502 })

		if (err.message === "empty") return new Response("Error while parsing authentication payload: parse result was empty.", { status: 500 })
	}

	return new Response("An unknown error occured while trying to verify the SSO callback.", { status: 500 })
}
