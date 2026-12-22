import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { today } from '../utils/dates';
import ReadingForm from './ReadingForm';

function setup(props) {
  const onSave = vi.fn().mockResolvedValue();
  render(<ReadingForm onSave={onSave} {...props} />);
  return { onSave: props?.onSave ?? onSave, user: userEvent.setup() };
}

const valueInput = () => screen.getByLabelText('Glucose (mg/dl)');
const submit = () => screen.getByRole('button', { name: 'Add reading' });

test('asks for a value when it is empty', async () => {
  const { onSave, user } = setup();
  await user.click(submit());
  expect(screen.getByText('Please enter a glucose value.')).toBeInTheDocument();
  expect(onSave).not.toHaveBeenCalled();
});

test.each(['39', '601', '99.5', 'abc'])('does not accept %s as a value', async (value) => {
  const { onSave, user } = setup();
  await user.type(valueInput(), value);
  await user.click(submit());
  expect(screen.getByText('Value must be between 40 and 600 mg/dl.')).toBeInTheDocument();
  expect(onSave).not.toHaveBeenCalled();
});

test('does not accept a future date', async () => {
  const { onSave, user } = setup();
  const date = screen.getByLabelText('Date');
  await user.clear(date);
  await user.type(date, '2999-01-01');
  await user.type(valueInput(), '100');
  await user.click(submit());
  expect(screen.getByText('Date cannot be in the future.')).toBeInTheDocument();
  expect(onSave).not.toHaveBeenCalled();
});

test('saves a valid reading and clears the value', async () => {
  const { onSave, user } = setup();
  await user.selectOptions(screen.getByLabelText('Time slot'), 'After lunch');
  await user.type(valueInput(), '142');
  await user.click(submit());
  expect(onSave).toHaveBeenCalledWith({ date: today(), slot: 'after_lunch', value: 142 });
  expect(valueInput()).toHaveValue('');
});

test('shows errors from the server and keeps the value', async () => {
  const message = 'You already have an After lunch reading for this date.';
  const onSave = vi.fn().mockRejectedValue(Object.assign(new Error(message), { field: 'slot' }));
  const { user } = setup({ onSave });
  await user.type(valueInput(), '142');
  await user.click(submit());
  expect(await screen.findByText(message)).toBeInTheDocument();
  expect(valueInput()).toHaveValue('142');
});

test('is filled in when editing', () => {
  setup({ reading: { id: 1, date: '2025-10-15', slot: 'after_dinner', value: 160 } });
  expect(screen.getByLabelText('Date')).toHaveValue('2025-10-15');
  expect(screen.getByLabelText('Time slot')).toHaveValue('after_dinner');
  expect(valueInput()).toHaveValue('160');
  expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
});
