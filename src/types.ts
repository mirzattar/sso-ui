export type CASResponse = {
	serviceResponse: SuccessfulAuth | FailedAuth
}

export type SuccessfulAuth = {
	authenticationSuccess: {
		user: string,
		attributes: {
			ldap_cn: string
			kd_org: `${number}.${number}.${number}.${number}`
			peran_user: "mahasiswa" | "staff"
			nama: string
			npm: `${number}`
		}
	}
}

export type FailedAuth = {
	authenticationFailure: {
		code: string
		description: string
	}
}
