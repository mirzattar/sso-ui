import { Context } from "hono"
import { XMLParser } from "fast-xml-parser"

type CASResponse = {
	serviceResponse: SuccessfulAuth | FailedAuth
}

type SuccessfulAuth = {
	authenticationSuccess: {
		user: string,
		attributes: {
			ldap_cn: string
			kd_org: string
			peran_user: "mahasiswa" | "staff"
			nama: string
			npm: string
		}
	}
}

type FailedAuth = {
	authenticationFailure: {
		code: string
		description: string
	}
}

const SSO_URL = "https://sso.ui.ac.id/cas2" as const
const SESSION_COOKIE_NAME = "app_session" as const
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

	console.log(validateEndpoint)

	const response = await fetch(validateEndpoint)
		.then(r => r.text())
		.then(t => {
			console.log(t)
			return parser.parse(t) as CASResponse | undefined
		})
		.then(data => {
			if (!data) return
			return data.serviceResponse
		})

	if (response) {
		return new Response(JSON.stringify(response), {
			headers: { "Content-Type": "application/json" }
		})
	}
	return new Response("An error occured while trying to verify the SSO callback.", { status: 502 })
}
