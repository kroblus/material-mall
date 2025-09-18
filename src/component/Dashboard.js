import React from 'react';
import { Grid, Paper, Typography, Box, CircularProgress } from '@mui/material';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';

const data = [
    { name: 'Jan', sales: 30, expense: 20 },
    { name: 'Feb', sales: 40, expense: 30 },
    // Add data for each month
];

const ProgressCard = ({ title, value }) => (
    <Paper sx={{ p: 2, textAlign: 'center' }}>
        <Typography variant="h6">{title}</Typography>
        <CircularProgress variant="determinate" value={value} size={60} />
        <Typography variant="h5">{`${value}%`}</Typography>
    </Paper>
);

const Dashboard = () => {
    return (
        <Box sx={{ flexGrow: 1, p: 3 }}>
            <Typography variant="h4" gutterBottom>
                Good Morning, Maruf!
            </Typography>
            <Grid container spacing={3}>
                <Grid item xs={12} md={6} lg={4}>
                    <Paper sx={{ p: 2 }}>
                        <Typography variant="h6"><ShoppingCartIcon /> Today's Visit</Typography>
                        <Typography variant="h4">15,350.25</Typography>
                    </Paper>
                </Grid>
                <Grid item xs={12} md={6} lg={4}>
                    <Paper sx={{ p: 2 }}>
                        <Typography variant="h6">Today's Total Sales</Typography>
                        <Typography variant="h4">$10,360.66</Typography>
                    </Paper>
                </Grid>
                <Grid item xs={12} md={6} lg={4}>
                    <Paper sx={{ p: 2 }}>
                        <Typography variant="h6">Order</Typography>
                        <Typography variant="h4">32,350</Typography>
                    </Paper>
                </Grid>
                {/* Add other grid items similarly */}
                <Grid item xs={12} md={6} lg={4}>
                    <ProgressCard title="Product Share" value={39.56} />
                </Grid>
                <Grid item xs={12}>
                    <Paper sx={{ p: 2 }}>
                        <Typography variant="h6">Analytics</Typography>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={data}>
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip />
                                <Bar dataKey="sales" fill="#8884d8" />
                                <Bar dataKey="expense" fill="#82ca9d" />
                            </BarChart>
                        </ResponsiveContainer>
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    );
};

export default Dashboard;
