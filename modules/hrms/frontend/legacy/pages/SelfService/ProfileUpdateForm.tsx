// @ts-nocheck
import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Avatar,
  IconButton,
  Alert,
  Snackbar,
  Divider,
  CircularProgress,
  InputAdornment,
} from '@mui/material';
import {
  Save as SaveIcon,
  Cancel as CancelIcon,
  PhotoCamera as PhotoCameraIcon,
  Edit as EditIcon,
} from '@mui/icons-material';
import { useNavigate } from '@hrms/router';
import { apiService, getPublicUrl } from '../../services/api';

// Hidden on request: profile is view-only and has no emergency contact section.
const SHOW_EDIT_PROFILE = false;
const SHOW_EMERGENCY_CONTACT = false;

interface EmployeeProfile {
  id: number;
  employeeId: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  mobile: string;
  dateOfBirth: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  address: string;
  city: string;
  state: string;
  pincode: string;
  photoPath?: string;
  emergencyContactName: string;
  emergencyContactNumber: string;
  emergencyContactRelation: string;
  personalEmail?: string;
  alternateNumber?: string;
  maritalStatus: 'SINGLE' | 'MARRIED' | 'DIVORCED' | 'WIDOWED';
  bloodGroup?: string;
  manpowerTypeId?: number;
  departmentId?: number;
  designationId?: number;
  workLocationId?: number;
  shiftId?: number;
  joiningDate?: string;
}

const ProfileUpdateForm: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const clearError = (field: string) =>
    setErrors(prev => (prev[field] ? (({ [field]: _, ...rest }) => rest)(prev) : prev));
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error' | 'warning'
  });

  const [profile, setProfile] = useState<EmployeeProfile>({
    id: 1,
    employeeId: 'EMP001',
    firstName: '',
    lastName: '',
    email: '',
    mobile: '',
    dateOfBirth: '',
    gender: 'MALE',
    address: '',
    city: '',
    state: '',
    pincode: '',
    emergencyContactName: '',
    emergencyContactNumber: '',
    emergencyContactRelation: '',
    maritalStatus: 'SINGLE',
    manpowerTypeId: 0,
    departmentId: 0,
    designationId: 0,
    workLocationId: 0,
    shiftId: 0,
    joiningDate: '',
  });

  const [rawPhotoPath, setRawPhotoPath] = useState<string | undefined>(undefined);
  const [originalProfile, setOriginalProfile] = useState<EmployeeProfile>(profile);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const response = await apiService.getCurrentEmployeeProfile();
      if (response.success && response.data) {
        const data = response.data;
        const mappedProfile: EmployeeProfile = {
          id: data.id,
          employeeId: data.employeeId,
          firstName: data.firstName || '',
          lastName: data.lastName || '',
          email: data.email || '',
          mobile: data.mobile || '',
          dateOfBirth: data.dateOfBirth || '',
          gender: data.gender || 'MALE',
          address: data.address || '',
          city: data.city || '',
          state: data.state || '',
          pincode: data.pincode || '',
          photoPath: data.photoPath 
            ? getPublicUrl(data.photoPath)
            : undefined,
          emergencyContactName: data.emergencyContactName || '',
          emergencyContactNumber: data.emergencyContactNumber || '',
          emergencyContactRelation: data.emergencyContactRelation || '',
          personalEmail: data.personalEmail || '',
          alternateNumber: data.alternateNumber || '',
          maritalStatus: data.maritalStatus || 'SINGLE',
          bloodGroup: data.bloodGroup || '',
          manpowerTypeId: data.manpowerTypeId,
          departmentId: data.departmentId,
          designationId: data.designationId,
          workLocationId: data.workLocationId,
          shiftId: data.shiftId,
          joiningDate: data.joiningDate,
        };
        setRawPhotoPath(data.photoPath);
        setProfile(mappedProfile);
        setOriginalProfile(mappedProfile);
      } else {
        setSnackbar({ open: true, message: response.message || 'Error loading profile', severity: 'error' });
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      setSnackbar({ open: true, message: 'Error loading profile', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedPhoto(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setProfile(prev => ({ ...prev, photoPath: e.target?.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleInputChange = (field: keyof EmployeeProfile) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement> | any
  ) => {
    const value = event.target.value;
    clearError(field as string);
    setProfile(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleMobileChange = (field: 'mobile' | 'alternateNumber' | 'emergencyContactNumber') => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = event.target.value.replace(/\D/g, '').slice(0, 10);
    clearError(field);
    setProfile(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const [pincodeLoading, setPincodeLoading] = useState(false);

  const handlePincodeChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value.replace(/\D/g, '').slice(0, 6);
    clearError('pincode');
    setProfile(prev => ({ ...prev, pincode: value }));

    if (value.length === 6) {
      setPincodeLoading(true);
      try {
        const response = await fetch(`https://api.postalpincode.in/pincode/${value}`);
        if (response.ok) {
          const data = await response.json();
          if (data && data[0] && data[0].Status === 'Success' && data[0].PostOffice && data[0].PostOffice.length > 0) {
            const postOffice = data[0].PostOffice[0];
            const city = postOffice.District || postOffice.Block || postOffice.Name || '';
            const state = postOffice.State || '';

            setProfile(prev => ({
              ...prev,
              city: city || prev.city,
              state: state || prev.state
            }));

            setSnackbar({
              open: true,
              message: `Address details fetched: ${city ? city + ', ' : ''}${state}`,
              severity: 'success'
            });
          } else {
            setSnackbar({
              open: true,
              message: 'Invalid Pincode or no records found',
              severity: 'warning'
            });
          }
        }
      } catch (error) {
        console.error('Error fetching pincode details:', error);
      } finally {
        setPincodeLoading(false);
      }
    }
  };

  const validateForm = (): Record<string, string> => {
    const e: Record<string, string> = {};
    const v = (x?: string | null) => (x || '').trim();
    const NAME = /^[A-Za-z][A-Za-z .'-]{1,49}$/;
    const PLACE = /^[A-Za-z][A-Za-z .()-]{1,49}$/;
    const MOBILE = /^[6-9][0-9]{9}$/;
    const PLACEHOLDER = /^(n\/?a|na|none|null|-+|\.+)$/i;

    if (!v(profile.firstName)) e.firstName = 'First name is required';
    else if (!NAME.test(v(profile.firstName))) e.firstName = 'Use letters only (2-50), no email or numbers';

    if (!v(profile.lastName)) e.lastName = 'Last name is required';
    else if (!NAME.test(v(profile.lastName))) e.lastName = 'Use letters only (2-50)';

    if (!v(profile.mobile)) e.mobile = 'Mobile number is required';
    else if (!MOBILE.test(v(profile.mobile))) e.mobile = 'Enter a valid 10-digit mobile starting with 6-9';

    if (v(profile.alternateNumber)) {
      if (!MOBILE.test(v(profile.alternateNumber))) e.alternateNumber = 'Enter a valid 10-digit number starting with 6-9';
      else if (v(profile.alternateNumber) === v(profile.mobile)) e.alternateNumber = 'Must be different from mobile number';
    }

    if (v(profile.bloodGroup) && !/^(A|B|AB|O)[+-]$/i.test(v(profile.bloodGroup).replace(/\s|ve$/gi, '')))
      e.bloodGroup = 'Use A+, A-, B+, B-, AB+, AB-, O+ or O-';

    if (!v(profile.address)) e.address = 'Address is required';
    else if (v(profile.address).length < 10 || PLACEHOLDER.test(v(profile.address))) e.address = 'Enter the full address (at least 10 characters)';

    if (!v(profile.city) || PLACEHOLDER.test(v(profile.city))) e.city = 'City is required';
    else if (!PLACE.test(v(profile.city))) e.city = 'Use letters only';

    if (!v(profile.state) || PLACEHOLDER.test(v(profile.state))) e.state = 'State is required';
    else if (!PLACE.test(v(profile.state))) e.state = 'Use letters only';

    if (!v(profile.pincode)) e.pincode = 'Pincode is required';
    else if (!/^[1-9][0-9]{5}$/.test(v(profile.pincode))) e.pincode = 'Enter a valid 6-digit pincode';

    if (SHOW_EMERGENCY_CONTACT) {
    if (!v(profile.emergencyContactName)) e.emergencyContactName = 'Emergency contact name is required';
    else if (!NAME.test(v(profile.emergencyContactName))) e.emergencyContactName = 'Use letters only (2-50)';

    if (!v(profile.emergencyContactNumber)) e.emergencyContactNumber = 'Emergency contact number is required';
    else if (!MOBILE.test(v(profile.emergencyContactNumber))) e.emergencyContactNumber = 'Enter a valid 10-digit number starting with 6-9';
    else if (v(profile.emergencyContactNumber) === v(profile.mobile)) e.emergencyContactNumber = 'Must be different from your own mobile number';

    if (!v(profile.emergencyContactRelation)) e.emergencyContactRelation = 'Relationship is required';
    else if (!/^[A-Za-z][A-Za-z ]{1,29}$/.test(v(profile.emergencyContactRelation))) e.emergencyContactRelation = 'Use letters only, e.g. Father';

    }
    return e;
  };

  // Props for a field's inline error (only shown while editing).
  const fieldError = (field: string, hint = '') => ({
    error: editMode && Boolean(errors[field]),
    helperText: (editMode && errors[field]) || hint,
  });

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const fieldErrors = validateForm();
    setErrors(fieldErrors);
    const validationErrors = Object.values(fieldErrors);
    if (validationErrors.length > 0) {
      setSnackbar({
        open: true,
        message: 'Please fix the highlighted fields:\n' + validationErrors.join('\n'),
        severity: 'error'
      });
      return;
    }

    try {
      setLoading(true);
      const updateData: any = { ...profile };

      // Handle photoPath: if new photo selected, it's handled by updateEmployeeWithPhoto.
      // If not, we should send the raw relative path, not the full URL preview.
      if (selectedPhoto) {
        delete updateData.photoPath;
      } else {
        updateData.photoPath = rawPhotoPath;
      }

      console.log('Submitting profile update:', updateData);

      let response;
      if (selectedPhoto) {
        response = await apiService.updateEmployeeWithPhoto(profile.id, updateData, selectedPhoto);
      } else {
        response = await apiService.updateEmployee(profile.id, updateData);
      }

      if (response.success) {
        setSnackbar({ open: true, message: 'Profile updated successfully!', severity: 'success' });
        loadProfile(); // Reload to get updated data and paths
        setEditMode(false);
        setSelectedPhoto(null);
      } else {
        console.error('Update failed:', response);
        setSnackbar({ open: true, message: response.message || 'Error updating profile', severity: 'error' });
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      setSnackbar({ open: true, message: 'Error updating profile. Please try again.', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setProfile(originalProfile);
    setErrors({});
    setEditMode(false);
  };

  const handleEdit = () => {
    setEditMode(true);
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold' }}>
          My Profile
        </Typography>
        {SHOW_EDIT_PROFILE && !editMode && (
          <Button
            variant="contained"
            startIcon={<EditIcon />}
            onClick={handleEdit}
          >
            Edit Profile
          </Button>
        )}
      </Box>
      <Paper elevation={2} sx={{ p: 3 }}>
        <form onSubmit={handleSubmit} noValidate>
          <Grid container spacing={3}>
            {/* Profile Photo Section */}
            <Grid sx={{ textAlign: 'center', mb: 2 }} size={12}>
              <Avatar
                sx={{ width: 120, height: 120, mx: 'auto', mb: 2 }}
                src={profile.photoPath}
              >
                {profile.firstName?.charAt(0)}{profile.lastName?.charAt(0)}
              </Avatar>
              {editMode && (
                <>
                  <IconButton color="primary" component="label">
                    <input hidden accept="image/*" type="file" onChange={handlePhotoChange} />
                    <PhotoCameraIcon />
                  </IconButton>
                  <Typography variant="caption" display="block">
                    Update Photo
                  </Typography>
                </>
              )}
            </Grid>

            {/* Basic Information */}
            <Grid size={12}>
              <Typography variant="h6" gutterBottom>
                Basic Information
              </Typography>
              <Divider sx={{ mb: 2 }} />
            </Grid>

            <Grid
              size={{
                xs: 12,
                md: 4
              }}>
              <TextField
                fullWidth
                label="Employee ID"
                value={profile.employeeId}
                InputProps={{ readOnly: true }}
                variant={editMode ? "outlined" : "standard"}
              />
            </Grid>

            <Grid
              size={{
                xs: 12,
                md: 4
              }}>
              <TextField
                fullWidth
                label="First Name"
                required
                value={profile.firstName}
                onChange={handleInputChange('firstName')}
                {...fieldError('firstName')}
                InputProps={{ readOnly: !editMode }}
                variant={editMode ? "outlined" : "standard"}
              />
            </Grid>

            <Grid
              size={{
                xs: 12,
                md: 4
              }}>
              <TextField
                fullWidth
                label="Last Name"
                required
                value={profile.lastName}
                onChange={handleInputChange('lastName')}
                {...fieldError('lastName')}
                InputProps={{ readOnly: !editMode }}
                variant={editMode ? "outlined" : "standard"}
              />
            </Grid>

            <Grid
              size={{
                xs: 12,
                md: 6
              }}>
              <TextField
                fullWidth
                label="Official Email"
                value={profile.email}
                InputProps={{ readOnly: true }}
                variant={editMode ? "outlined" : "standard"}
                helperText="Contact HR to change official email"
              />
            </Grid>



            <Grid
              size={{
                xs: 12,
                md: 4
              }}>
              <TextField
                fullWidth
                label="Mobile Number"
                required
                value={profile.mobile}
                onChange={handleMobileChange('mobile')}
                inputProps={{ maxLength: 10, inputMode: 'numeric', pattern: '[0-9]*' }}
                InputProps={{ readOnly: !editMode }}
                {...fieldError('mobile')}
                variant={editMode ? "outlined" : "standard"}
              />
            </Grid>

            <Grid
              size={{
                xs: 12,
                md: 4
              }}>
              <TextField
                fullWidth
                label="Alternate Number"
                value={profile.alternateNumber || ''}
                onChange={handleMobileChange('alternateNumber')}
                inputProps={{ maxLength: 10, inputMode: 'numeric', pattern: '[0-9]*' }}
                InputProps={{ readOnly: !editMode }}
                {...fieldError('alternateNumber')}
                variant={editMode ? "outlined" : "standard"}
              />
            </Grid>

            <Grid
              size={{
                xs: 12,
                md: 4
              }}>
              <TextField
                fullWidth
                label="Date of Birth"
                type="date"
                value={profile.dateOfBirth}
                InputProps={{ readOnly: true }}
                InputLabelProps={{ shrink: true }}
                variant={editMode ? "outlined" : "standard"}
                helperText="Contact HR to change date of birth"
              />
            </Grid>

            <Grid
              size={{
                xs: 12,
                md: 4
              }}>
              <FormControl fullWidth variant={editMode ? "outlined" : "standard"}>
                <InputLabel id="profile-gender-label" shrink={!!profile.gender || true}>Gender</InputLabel>
                <Select
                  labelId="profile-gender-label"
                  value={profile.gender}
                  label="Gender"
                  onChange={handleInputChange('gender')}
                  disabled={!editMode}
                  displayEmpty
                  renderValue={(selected: any) => {
                    if (!selected || selected === '' || selected === null || selected === undefined) {
                      return <span style={{
                        color: 'rgba(0, 0, 0, 0.6)',
                        fontSize: '0.875rem',
                        display: 'inline-block',
                        overflow: 'visible',
                        textOverflow: 'clip',
                        whiteSpace: 'nowrap',
                        width: '100%'
                      }}>Select Gender</span>;
                    }
                    return <span style={{
                      color: 'rgba(0, 0, 0, 0.87)',
                      fontSize: '0.875rem',
                      display: 'inline-block',
                      overflow: 'visible',
                      textOverflow: 'clip',
                      whiteSpace: 'nowrap'
                    }}>{selected === 'MALE' ? 'Male' : selected === 'FEMALE' ? 'Female' : 'Other'}</span>;
                  }}
                  sx={{
                    '& .MuiSelect-select': {
                      paddingLeft: '20px !important',
                      paddingRight: '40px !important',
                      paddingTop: '14px !important',
                      paddingBottom: '14px !important',
                      overflow: 'visible !important',
                      textOverflow: 'clip !important',
                      whiteSpace: 'nowrap !important',
                      width: '100% !important',
                      boxSizing: 'border-box !important',
                      '@media (max-width:600px)': {
                        paddingLeft: '16px !important',
                        paddingRight: '32px !important',
                        paddingTop: '10px !important',
                        paddingBottom: '10px !important',
                      },
                    },
                    '& .MuiSelect-select > span': {
                      overflow: 'visible !important',
                      textOverflow: 'clip !important',
                      whiteSpace: 'nowrap !important',
                      maxWidth: 'none !important',
                      width: 'auto !important',
                    },
                  }}
                >
                  <MenuItem value="MALE">Male</MenuItem>
                  <MenuItem value="FEMALE">Female</MenuItem>
                  <MenuItem value="OTHER">Other</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid
              size={{
                xs: 12,
                md: 4
              }}>
              <FormControl fullWidth variant={editMode ? "outlined" : "standard"}>
                <InputLabel>Marital Status</InputLabel>
                <Select
                  value={profile.maritalStatus}
                  label="Marital Status"
                  onChange={handleInputChange('maritalStatus')}
                  disabled={!editMode}
                >
                  <MenuItem value="SINGLE">Single</MenuItem>
                  <MenuItem value="MARRIED">Married</MenuItem>
                  <MenuItem value="DIVORCED">Divorced</MenuItem>
                  <MenuItem value="WIDOWED">Widowed</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid
              size={{
                xs: 12,
                md: 4
              }}>
              <TextField
                fullWidth
                label="Blood Group"
                value={profile.bloodGroup || ''}
                onChange={handleInputChange('bloodGroup')}
                {...fieldError('bloodGroup', editMode ? 'e.g. B+' : '')}
                InputProps={{ readOnly: !editMode }}
                variant={editMode ? "outlined" : "standard"}
              />
            </Grid>

            {/* Address Information */}
            <Grid size={12}>
              <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                Address Information
              </Typography>
              <Divider sx={{ mb: 2 }} />
            </Grid>

            <Grid size={12}>
              <TextField
                fullWidth
                label="Address"
                multiline
                rows={2}
                required
                value={profile.address}
                onChange={handleInputChange('address')}
                {...fieldError('address')}
                InputProps={{ readOnly: !editMode }}
                variant={editMode ? "outlined" : "standard"}
              />
            </Grid>

            <Grid
              size={{
                xs: 12,
                md: 4
              }}>
              <TextField
                fullWidth
                label="City"
                required
                value={profile.city}
                onChange={handleInputChange('city')}
                {...fieldError('city')}
                InputProps={{ readOnly: !editMode }}
                variant={editMode ? "outlined" : "standard"}
              />
            </Grid>

            <Grid
              size={{
                xs: 12,
                md: 4
              }}>
              <TextField
                fullWidth
                label="State"
                required
                value={profile.state}
                onChange={handleInputChange('state')}
                {...fieldError('state')}
                InputProps={{ readOnly: !editMode }}
                variant={editMode ? "outlined" : "standard"}
              />
            </Grid>

            <Grid
              size={{
                xs: 12,
                md: 4
              }}>
              <TextField
                fullWidth
                label="Pincode"
                required
                value={profile.pincode}
                onChange={handlePincodeChange}
                inputProps={{ maxLength: 6 }}
                InputProps={{
                  readOnly: !editMode,
                  endAdornment: pincodeLoading ? (
                    <InputAdornment position="end">
                      <CircularProgress size={20} />
                    </InputAdornment>
                  ) : null,
                }}
                {...fieldError('pincode', pincodeLoading ? 'Fetching city & state...' : '')}
                variant={editMode ? "outlined" : "standard"}
              />
            </Grid>

            {SHOW_EMERGENCY_CONTACT && (<>
            {/* Emergency Contact */}
            <Grid size={12}>
              <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                Emergency Contact
              </Typography>
              <Divider sx={{ mb: 2 }} />
            </Grid>

            <Grid
              size={{
                xs: 12,
                md: 4
              }}>
              <TextField
                fullWidth
                label="Emergency Contact Name"
                required
                value={profile.emergencyContactName}
                onChange={handleInputChange('emergencyContactName')}
                {...fieldError('emergencyContactName')}
                InputProps={{ readOnly: !editMode }}
                variant={editMode ? "outlined" : "standard"}
              />
            </Grid>

            <Grid
              size={{
                xs: 12,
                md: 4
              }}>
              <TextField
                fullWidth
                label="Emergency Contact Number"
                required
                value={profile.emergencyContactNumber}
                onChange={handleMobileChange('emergencyContactNumber')}
                inputProps={{ maxLength: 10, inputMode: 'numeric', pattern: '[0-9]*' }}
                InputProps={{ readOnly: !editMode }}
                {...fieldError('emergencyContactNumber')}
                variant={editMode ? "outlined" : "standard"}
              />
            </Grid>

            <Grid
              size={{
                xs: 12,
                md: 4
              }}>
              <TextField
                fullWidth
                label="Relationship"
                required
                value={profile.emergencyContactRelation}
                onChange={handleInputChange('emergencyContactRelation')}
                {...fieldError('emergencyContactRelation')}
                InputProps={{ readOnly: !editMode }}
                variant={editMode ? "outlined" : "standard"}
              />
            </Grid>

            </>)}

            {editMode && (
              <Grid size={12}>
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 3 }}>
                  <Button
                    variant="outlined"
                    startIcon={<CancelIcon />}
                    onClick={handleCancel}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="contained"
                    startIcon={<SaveIcon />}
                    disabled={loading}
                  >
                    {loading ? 'Saving...' : 'Save Changes'}
                  </Button>
                </Box>
              </Grid>
            )}
          </Grid>
        </form>
      </Paper>
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          variant="filled"
          sx={{ whiteSpace: 'pre-line' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default ProfileUpdateForm;
