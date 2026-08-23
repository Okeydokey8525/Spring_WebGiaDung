import { getCsrfToken } from '@/lib/auth/client';

const ADMIN_ATTRIBUTES_ROOT = '/api/backend/v1/admin/attributes';

export interface AttributeValueResponse {
  id: number;
  attributeId: number;
  value: string;
  slug: string;
}

export interface AttributeResponse {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  values?: AttributeValueResponse[];
}

export interface CreateAttributePayload {
  name: string;
  slug: string;
  description?: string;
}

export interface UpdateAttributePayload {
  name: string;
  slug: string;
  description?: string;
}

export interface CreateAttributeValuePayload {
  value: string;
  slug: string;
}

export async function fetchAdminAttributes(): Promise<AttributeResponse[]> {
  try {
    const response = await fetch(ADMIN_ATTRIBUTES_ROOT, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return [];
    }

    const attributes = (await response.json()) as AttributeResponse[];

    // Fetch values for each attribute in parallel
    const enriched = await Promise.all(
      attributes.map(async (attr) => {
        try {
          const vals = await fetchAdminAttributeValues(attr.id);
          return { ...attr, values: vals };
        } catch {
          return { ...attr, values: [] };
        }
      })
    );

    return enriched;
  } catch {
    return [];
  }
}

export async function createAdminAttribute(
  payload: CreateAttributePayload
): Promise<AttributeResponse> {
  const csrf = await getCsrfToken();

  const response = await fetch(ADMIN_ATTRIBUTES_ROOT, {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể tạo thuộc tính');
  }

  return (await response.json()) as AttributeResponse;
}

export async function updateAdminAttribute(
  id: number,
  payload: UpdateAttributePayload
): Promise<AttributeResponse> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${ADMIN_ATTRIBUTES_ROOT}/${id}`, {
    method: 'PUT',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể cập nhật thuộc tính');
  }

  return (await response.json()) as AttributeResponse;
}

export async function deleteAdminAttribute(id: number): Promise<void> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${ADMIN_ATTRIBUTES_ROOT}/${id}`, {
    method: 'DELETE',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      [csrf.headerName]: csrf.token,
    },
  });

  if (!response.ok && response.status !== 204) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể xóa thuộc tính');
  }
}

export async function fetchAdminAttributeValues(
  attributeId: number
): Promise<AttributeValueResponse[]> {
  try {
    const response = await fetch(`${ADMIN_ATTRIBUTES_ROOT}/${attributeId}/values`, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return [];
    }

    return (await response.json()) as AttributeValueResponse[];
  } catch {
    return [];
  }
}

export async function createAdminAttributeValue(
  attributeId: number,
  payload: CreateAttributeValuePayload
): Promise<AttributeValueResponse> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${ADMIN_ATTRIBUTES_ROOT}/${attributeId}/values`, {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể thêm giá trị thuộc tính');
  }

  return (await response.json()) as AttributeValueResponse;
}

export async function deleteAdminAttributeValue(
  attributeId: number,
  valueId: number
): Promise<void> {
  const csrf = await getCsrfToken();

  const response = await fetch(
    `${ADMIN_ATTRIBUTES_ROOT}/${attributeId}/values/${valueId}`,
    {
      method: 'DELETE',
      credentials: 'include',
      cache: 'no-store',
      headers: {
        [csrf.headerName]: csrf.token,
      },
    }
  );

  if (!response.ok && response.status !== 204) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.detail || 'Không thể xóa giá trị thuộc tính');
  }
}
