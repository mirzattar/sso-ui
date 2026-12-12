import { XMLParser } from "fast-xml-parser"
import { Context } from "hono"
import { CASResponse } from "./types"

const SSO_URL = "https://sso.ui.ac.id/cas2" as const
const parser = new XMLParser({ ignoreAttributes: true, removeNSPrefix: true })

export async function redirectToSso<T extends Context>(c: T): Promise<Response> {
	const reqUrl = new URL(c.req.url)
	if (reqUrl.protocol !== "https:") return new Response("Please use HTTPS.", { status: 426 })

	const loginEndpoint =
		`${SSO_URL}/login`
		+ `?service=${encodeURIComponent(reqUrl.origin + "/callback")}`

	return c.redirect(loginEndpoint, 302)
}

export async function ssoCallback<T extends Context>(c: T): Promise<Response> {
	const serviceTicket = c.req.query("ticket")
	if (!serviceTicket) return new Response("Service ticket not found!", { status: 400 })

	const serviceUrl = new URL(c.req.url).origin + "/callback"
	const validateEndpoint =
		`${SSO_URL}/serviceValidate`
		+ `?service=${encodeURIComponent(serviceUrl)}`
		+ `&ticket=${serviceTicket}`
	console.log(validateEndpoint)

	try {
		const response = await fetch(validateEndpoint, {
			headers: {
				"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36",
				"Accept": "application/xml,text/xml"
			}
		})

		const responseText = await response.text()

		if (!response.ok) {
			return new Response(`CAS server responded with HTTP ${response.status} for service "${serviceUrl}". Raw response:\n\n${responseText}`, { status: 502 })
		}

		console.debug(responseText)

		const parsed = parser.parse(responseText) as CASResponse | undefined

		if (!parsed?.serviceResponse) return new Response(`Error while parsing authentication payload. Raw response:\n\n${responseText}`, { status: 500 })

		return new Response(JSON.stringify(parsed.serviceResponse), {
			headers: { "Content-Type": "application/json" }
		})
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err)
		return new Response(`Failed to reach SSO server: ${message}`, { status: 502 })
	}
}
