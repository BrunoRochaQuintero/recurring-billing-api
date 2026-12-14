<?php

namespace App\Http\Requests;

use App\Enums\PlanInterval;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePlanRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120', 'unique:plans,name'],
            'amount_cents' => ['required', 'integer', 'min:100'],
            'interval' => ['required', Rule::enum(PlanInterval::class)],
            'active' => ['sometimes', 'boolean'],
        ];
    }
}
