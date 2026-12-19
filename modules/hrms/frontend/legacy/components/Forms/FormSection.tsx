// @ts-nocheck
import React from 'react';
import { Box, Paper, Typography, Divider, Grid } from '@mui/material';
import { styled } from '@mui/material/styles';

// Flat section inside the form card: no nested shadows, separated by spacing.
const StyledPaper = styled(Box)(({ theme }) => ({
  padding: theme.spacing(0, 0, 4),
  "&:last-of-type": { paddingBottom: 0 },
}));

const SectionTitle = styled(Typography)(({ theme }) => ({
  fontWeight: 600,
  fontSize: 15,
  color: theme.palette.text.primary,
}));

export interface FormSectionProps {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  columns?: 1 | 2 | 3 | 4;
  spacing?: number;
  elevation?: number;
  sx?: any;
}

/**
 * FormSection component for grouping related form fields
 * 
 * @example
 * <FormSection title="Personal Information" subtitle="Enter your personal details">
 *   <FormField name="firstName" label="First Name" ... />
 *   <FormField name="lastName" label="Last Name" ... />
 * </FormSection>
 */
const FormSection: React.FC<FormSectionProps> = ({
  title,
  subtitle,
  children,
  columns = 2,
  spacing = 3,
  elevation = 2,
  sx,
}) => {
  return (
    <StyledPaper sx={sx}>
      {title && (
        <Box sx={{ mb: 2.5, pb: 1, borderBottom: "1px solid", borderColor: "divider" }}>
          <SectionTitle>{title}</SectionTitle>
          {subtitle && (
            <Typography sx={{ fontSize: 12.5, color: "text.secondary", mt: 0.25 }}>
              {subtitle}
            </Typography>
          )}
        </Box>
      )}
      <Grid container spacing={spacing}>
        {/* MUI v7 Grid: use size (item/xs/sm are ignored). Skip empty conditional children. */}
        {React.Children.toArray(children).filter(Boolean).map((child, index) => (
          <Grid
            size={{ xs: 12, sm: columns === 1 ? 12 : 6, md: columns === 1 ? 12 : columns === 2 ? 6 : columns === 3 ? 4 : 3 }}
            key={index}
          >
            {child}
          </Grid>
        ))}
      </Grid>
    </StyledPaper>
  );
};

export default FormSection;











