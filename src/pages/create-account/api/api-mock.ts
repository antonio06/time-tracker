import * as model from './api-model';
import { readJsonResponse } from '@/common/helpers';

const baseUrl = `${import.meta.env.VITE_BASE_URL}/api/create-account`;


export const createAccountMock = async (credentials: model.UserCredentials): Promise<model.User> => {
	// Implement the real API call here
	const response = await fetch(baseUrl, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
		},
		body: JSON.stringify(credentials),
	});

	return readJsonResponse<model.User>(response);
};